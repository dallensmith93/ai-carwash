class PricingAgent {
  constructor(config = {}) {
    this.name = config.name ?? "PricingAgent";
  }

  run({ prioritizedCars = [], controls = {} }) {
    const queueDepth = prioritizedCars.length;
    const queueLoadMultiplier = queueDepth >= 6 ? 1.25 : queueDepth >= 4 ? 1.15 : 1;
    const manualRushMultiplier = controls.forceRush ? 1.15 : 1;
    const multiplier = Number((queueLoadMultiplier * manualRushMultiplier).toFixed(2));
    const rushMode = multiplier > 1;

    const pricedCars = prioritizedCars.map((car) => ({
      ...car,
      basePrice: this.getBasePrice(car),
      adjustedPrice: Number((this.getBasePrice(car) * multiplier).toFixed(2)),
    }));

    return {
      agent: this.name,
      rushMode,
      multiplier,
      pricedCars,
      reasoning: rushMode
        ? `Rush pricing enabled because queue depth is ${queueDepth}${controls.forceRush ? " and manual rush mode is on" : ""}.`
        : `Standard pricing active with queue depth ${queueDepth}.`,
    };
  }

  getBasePrice(car) {
    const servicePriceMap = {
      basic: 18,
      deluxe: 28,
      detail: 45,
    };

    const vehicleUpcharge =
      car.vehicleType === "truck" || car.vehicleType === "van" ? 8 : 0;

    return servicePriceMap[car.serviceLevel] + vehicleUpcharge;
  }
}

module.exports = PricingAgent;
