/*
 * PID tuner demo, modelled on the ControlLogix PID instruction with independent gains:
 *   CV = Kp * E  +  Ki * ∫E dt  -  Kd * dPV/dt        E = SP - PV
 *   Kp has no units, Ki is 1/s, Kd is s. Derivative is on PV, with no smoothing.
 * The process is first order plus dead time. The score is IAE: lower is better.
 */
(() => {
  const form = document.querySelector('#pid-form');
  if (!form) return;

  // Process settings (time constant and dead time in seconds). Pick the level on the PROCESS line.
  const LEVELS = {
    easy: { gain: 1, timeConstant: 60, deadTime: 5 },
    medium: { gain: 1.5, timeConstant: 60, deadTime: 15 },
    hard: { gain: 2, timeConstant: 60, deadTime: 30 },
  };
  const PROCESS = LEVELS.medium;

  // Test run. SP, PV, CV and load are all in %, times are in seconds.
  const UPDATE_TIME = 0.5;
  const RUN_TIME = 600; // also labelled on the chart in index.html
  const START_SP = 30;
  const NEW_SP = 60;
  const SP_STEP_AT = 20;
  const LOAD = -10; // disturbance added to the process input
  const LOAD_AT = 300;

  const limit = (value) => Math.min(100, Math.max(0, value));

  function simulate(kp, ki, kd) {
    const startCv = START_SP / PROCESS.gain; // holds PV at the starting SP
    const deadTimeQueue = Array(PROCESS.deadTime / UPDATE_TIME).fill(startCv);
    const trend = { sp: [], pv: [], cv: [] };
    let pv = START_SP;
    let lastPv = START_SP;
    let integral = startCv;
    let iae = 0;

    for (let time = 0; time <= RUN_TIME; time += UPDATE_TIME) {
      // Controller
      const sp = time < SP_STEP_AT ? START_SP : NEW_SP;
      const error = sp - pv;
      const proportional = kp * error;
      const derivative = (-kd * (pv - lastPv)) / UPDATE_TIME;
      const newIntegral = integral + ki * error * UPDATE_TIME;
      const output = proportional + newIntegral + derivative;
      const cv = limit(output);
      if (cv === output) integral = newIntegral; // no windup while CV is at a limit
      lastPv = pv;

      // Record
      trend.sp.push(sp);
      trend.pv.push(pv);
      trend.cv.push(cv);
      iae += Math.abs(error) * UPDATE_TIME;

      // Process
      deadTimeQueue.push(cv);
      const input = deadTimeQueue.shift() + (time >= LOAD_AT ? LOAD : 0);
      pv += ((PROCESS.gain * input - pv) * UPDATE_TIME) / PROCESS.timeConstant;
    }
    return { trend, iae: Math.round(iae) };
  }

  // Draws 0 to 100 % values across the chart (x 30 to 630), upwards from `bottom`
  function plot(id, values, bottom, height) {
    const points = values.map((value, i) => {
      const x = 30 + (600 * i) / (values.length - 1);
      const y = bottom - (height * limit(value)) / 100;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    document.querySelector(id).setAttribute('points', points.join(' '));
  }

  const show = (id, text) => (document.querySelector(id).textContent = text);

  let previous;
  let best;

  function run() {
    const read = (name) => Math.max(0, Number(form.elements[name].value));
    const { trend, iae } = simulate(read('kp'), read('ki'), read('kd'));

    plot('#pid-sp', trend.sp, 170, 160);
    plot('#pid-pv', trend.pv, 170, 160);
    plot('#pid-cv', trend.cv, 280, 90);

    let verdict = '';
    if (iae < previous) verdict = 'Better';
    if (iae > previous) verdict = 'Worse';
    best = Math.min(iae, best ?? iae);

    show('#pid-iae', iae);
    show('#pid-verdict', verdict);
    show('#pid-previous', previous ?? '-');
    show('#pid-best', best);
    previous = iae;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    run();
  });
  run();
})();
