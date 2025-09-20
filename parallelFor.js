
const { createHash } = require('crypto');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const fs = require('node:fs')
const sqlite3 = require('sqlite3').verbose();

// Function to wrap parallel execution
function parallelFor(tasks) {
  // Start a worker for each task and store each promise
  const promises = tasks.map((task, index) => {
    return new Promise((resolve, reject) => {
      const worker = new Worker(__filename, { workerData: { task: task.toString(), index } });
      let memory = [];
      let stream = fs.createWriteStream('save.txt', {flags: 'a'});
      let db = new sqlite3.Database('./tutorial.db', (err) => {
        if (err) {
          return console.error(err.message);
        }
        db.run(`CREATE TABLE IF NOT EXISTS records(
          ip text,
          hash text PRIMARY KEY
        )`)
      });

      worker.on('message', (message) => {
        if (message.log) {
          console.log(message.message)
        }
        else if (message.file) {
          let db = new sqlite3.Database('./tutorial.db', (err) => {
            if (err) {
              return console.error(err.message);
            }
            db.run(`CREATE TABLE IF NOT EXISTS records(
              ip text,
              hash text PRIMARY KEY
            )`)
            // console.log('Connected successfully.');

              let statement = db.prepare("INSERT INTO records(ip, hash) VALUES(?, ?)");
            for (let i = 0; i < message.message.length; ++i) {
              statement.run([message.message[i].ip, message.message[i].hash], (res, err)=>{
                if (err)
                  console.log("ERR " + err);
              })
              
            }
            statement.finalize();
            db.close();
          });
          // stream.write(message.message.join('\n')+"\n")

          // memory.push(message.message + '\n');
        }
        else
          resolve();
      });
      worker.on('error', reject);
      worker.on('exit', (code) => {
        if (code !== 0) reject(new Error(`Worker stopped with exit code ${code}`));
      });
    });
  });

  // Wait for all workers to complete and return results
  return Promise.all(promises);
}

// Check if we are in the main thread
if (isMainThread) {
  // Export parallelFor for use elsewhere
  module.exports = parallelFor;
} else {
  // Worker thread: Execute the function passed as a string
  const { task, index } = workerData;
  let count = 256;
  let cores = 8;
  let range = count / cores;
  let startIndex = index * range;
  let endIndex = (index + 1) * range;
  for (let i0 = startIndex; i0 < endIndex; ++i0) {
    for (let i1 = 0; i1 < 256; ++i1) {
      for (let i2 = 0; i2 < 256; ++i2) {
        const arr = [];
        for (let i3 = 0; i3 < 256; ++i3) {
          let hash = createHash('sha256').update(`${i0}:${i1}:${i2}:${i3}`).digest('hex'); //b64 is shorther than hex
          arr.push({ip:`${i0}:${i1}:${i2}:${i3}`, hash:`${hash}`});
        }
        parentPort.postMessage({file: true, message: arr});
        // fs.writeFile(`${startIndex}`, `${i0}:${i1}:${i2}`, ()=>{});
      }
      parentPort.postMessage({log: true, message: `index${index} ${(i0-startIndex)/range}:${i1}`});
    }
  }
  parentPort.postMessage(); // Send back the result with index for ordering
}