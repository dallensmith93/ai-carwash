const QueueAgent = require("./queueAgent");
const StaffAgent = require("./staffAgent");
const PricingAgent = require("./pricingAgent");

class ManagerAgent {
  constructor(config = {}) {
    this.name = config.name ?? "ManagerAgent";
    this.queueAgent = config.queueAgent ?? new QueueAgent();
    this.staffAgent = config.staffAgent ?? new StaffAgent();
    this.pricingAgent = config.pricingAgent ?? new PricingAgent();
  }

  run({ cars, employees, controls = {} }) {
    const queueState = this.queueAgent.run({ cars });
    const pricingState = this.pricingAgent.run({
      prioritizedCars: queueState.prioritizedCars,
      controls,
    });
    const staffingState = this.staffAgent.run({
      prioritizedCars: queueState.prioritizedCars,
      employees,
    });

    const summary = this.buildSummary({
      queueState,
      pricingState,
      staffingState,
    });

    return {
      agent: this.name,
      generatedAt: new Date().toISOString(),
      controls,
      summary,
      queue: queueState,
      pricing: pricingState,
      staffing: staffingState,
      logs: [
        `QueueAgent ranked ${queueState.prioritizedCars.length} cars.`,
        `PricingAgent applied a ${pricingState.multiplier.toFixed(2)}x price multiplier.`,
        `StaffAgent assigned ${staffingState.assignments.length} workers.`,
      ],
    };
  }

  buildSummary({ queueState, pricingState, staffingState }) {
    const nextCar = queueState.prioritizedCars[0] ?? null;
    const assignedWorkers = staffingState.assignments.length;
    const availableWorkers = staffingState.availableEmployees.length;

    return {
      nextCarId: nextCar?.id ?? null,
      nextCarLabel: nextCar
        ? `${nextCar.customerName} (${nextCar.vehicleType})`
        : "No cars waiting",
      queueDepth: queueState.prioritizedCars.length,
      assignedWorkers,
      availableWorkers,
      priceMultiplier: pricingState.multiplier,
      rushMode: pricingState.rushMode,
    };
  }
}

module.exports = ManagerAgent;
