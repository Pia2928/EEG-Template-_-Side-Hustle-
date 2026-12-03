// EEG marker hook. Called at every key moment of every box:
//   name: 'prompt_complete' | 'typing_start' | 'answer_submit' | 'rest_start' | 'rest_end' | 'rating_shown' | 'rating_submit'
//   box:  0..9, data: {condition: 'ai' | 'no_ai'}
// Every event is already logged on the server with timestamps. To ALSO send a trigger to your EEG
// software, put the call for your set-up here (e.g. iMotions API, a Lab Streaming Layer bridge,
// or a local trigger service). The recording software is not known to this code.
window.EEG_MARKER = function (name, box, data) {
  // example: fetch('http://localhost:8123/marker', {method:'POST', body: JSON.stringify({name, box, data})});
};
