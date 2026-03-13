class QueueAgent {
  constructor(config = {}) {
    this.name = config.name ?? "QueueAgent";
  }

  run({ cars = [] }) {
    const prioritizedCars = cars
      .map((car) => {
        const factors = this.getPriorityFactors(car);
        return {
          ...car,
          priorityScore: factors.score,
          priorityReasons: factors.reasons,
        };
      })
      .sort((left, right) => right.priorityScore - left.priorityScore);

    return {
      agent: this.name,
      prioritizedCars,
      backlogPressure: prioritizedCars.length >= 5 ? "high" : prioritizedCars.length >= 3 ? "medium" : "low",
    };
  }

  getPriorityFactors(car) {
    let score = 0;
    const reasons = [];

    score += car.waitMinutes * 1.4;
    reasons.push(`wait ${car.waitMinutes}m`);

    if (car.membershipTier === "premium") {
      score += 30;
      reasons.push("premium member");
    }

    if (car.serviceLevel === "detail") {
      score += 18;
      reasons.push("detail package");
    } else if (car.serviceLevel === "deluxe") {
      score += 10;
      reasons.push("deluxe package");
    }

    if (car.isExpress) {
      score += 12;
      reasons.push("express lane");
    }

    if (car.vehicleType === "truck" || car.vehicleType === "van") {
      score += 7;
      reasons.push("large vehicle");
    }

    if (car.dirtLevel >= 8) {
      score += 15;
      reasons.push("heavy soil");
    } else if (car.dirtLevel >= 5) {
      score += 8;
      reasons.push("moderate soil");
    }

    return { score, reasons };
  }
}

module.exports = QueueAgent;
