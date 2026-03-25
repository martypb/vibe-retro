import { spawn } from 'node:child_process';

const children = [
  spawn('npm', ['run', 'dev', '--workspace', 'backend'], { stdio: 'inherit', shell: true }),
  spawn('npm', ['run', 'dev', '--workspace', 'frontend'], { stdio: 'inherit', shell: true }),
];

let shuttingDown = false;

function shutdown(signal = 'SIGTERM') {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    shutdown(signal);
  });
}

for (const child of children) {
  child.on('exit', (code, signal) => {
    if (!shuttingDown) {
      shutdown();
    }

    if (signal) {
      process.exitCode = 0;
      return;
    }

    if (typeof code === 'number' && code !== 0) {
      process.exitCode = code;
    }
  });
}
