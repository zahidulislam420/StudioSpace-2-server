const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const doTimesOverlap = (existingStart, existingEnd, newStart, newEnd) =>
  timeToMinutes(existingStart) < timeToMinutes(newEnd) &&
  timeToMinutes(existingEnd) > timeToMinutes(newStart);

module.exports = { timeToMinutes, doTimesOverlap };
