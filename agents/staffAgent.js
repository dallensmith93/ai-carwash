class StaffAgent {
  constructor(config = {}) {
    this.name = config.name ?? "StaffAgent";
  }

  run({ prioritizedCars = [], employees = [] }) {
    const availableEmployees = employees
      .filter((employee) => employee.status === "available")
      .sort((left, right) => right.skillLevel - left.skillLevel);

    const assignments = [];
    const unassignedCars = [];
    const remainingEmployees = [...availableEmployees];

    for (const car of prioritizedCars) {
      const requiredStaff = this.getRequiredStaffCount(car);
      if (remainingEmployees.length < requiredStaff) {
        unassignedCars.push({
          carId: car.id,
          reason: `Needs ${requiredStaff} workers, only ${remainingEmployees.length} available.`,
        });
        continue;
      }

      const selectedEmployees = remainingEmployees.splice(0, requiredStaff);
      assignments.push({
        carId: car.id,
        customerName: car.customerName,
        serviceLevel: car.serviceLevel,
        employees: selectedEmployees.map((employee) => ({
          id: employee.id,
          name: employee.name,
          role: employee.role,
          skillLevel: employee.skillLevel,
        })),
      });
    }

    return {
      agent: this.name,
      assignments,
      availableEmployees: remainingEmployees,
      unassignedCars,
    };
  }

  getRequiredStaffCount(car) {
    if (car.serviceLevel === "detail") {
      return car.vehicleType === "truck" || car.vehicleType === "van" ? 3 : 2;
    }

    if (car.serviceLevel === "deluxe") {
      return 2;
    }

    return 1;
  }
}

module.exports = StaffAgent;
