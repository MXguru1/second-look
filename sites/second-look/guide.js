const order = ["danger", "device", "live", "paid", "threat", "shared"];

export function nextSteps(answers) {
  const selected = order.filter(id => answers.includes(id));
  return selected.length ? selected : ["verify"];
}
