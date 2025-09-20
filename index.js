const { createHash } = require('crypto');
const async = require('async');
const parallelFor = require('./parallelFor');

let hash = createHash('sha256').update('bacon').digest('hex');


let jobs = [];

for (let icore = 0; icore < 8; ++icore) {
    jobs.push((index) => {
    })
}
// console.log(jobs)
parallelFor(jobs).then(results => {
    console.log("FINISHED")
}).catch(err => {
    console.log(err)
})
// async.parallel(jobs)