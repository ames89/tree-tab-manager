document.getElementById('testBtn').onclick = function() {
    console.log(chrome. extension.getBackgroundPage());
    window.chrome. extension.getBackgroundPage().backgroundFunctionCallTest();
};

function setChildTextNode(elementId, text) {
  document.getElementById(elementId).innerText = text;
}

var bigArray = [];
for(var i = 0; i <= 62000; i++) {
}

(function(){
  document.addEventListener('DOMContentLoaded', function() {
    document.querySelector('#testMessage').addEventListener(
        'click', testMessage);
    document.querySelector('#testConnect').addEventListener(
        'click', testConnect);
  });
})();

function testMessage() {
   setChildTextNode("resultsRequest", "running...");

    console.time('testMessage');
    const timeStart = performance.now();


    chrome.runtime.sendMessage({counter: i}, function handler(response) {
      if (response.counter < 1000) {
        chrome.runtime.sendMessage({counter: response.counter, payload:bigArray}, handler);
      } else {
        const timeEnd = performance.now();
        console.timeEnd('testMessage');
        var usec = (timeEnd-timeStart) / response.counter;
        setChildTextNode("resultsRequest", usec + "msec");
      }
    });
}

function testConnect() {
    setChildTextNode("resultsConnect", "running...");

    console.time('testConnect');
    console.time('testConnect_SendFinished');
    const timeStart = performance.now();


    var port = chrome.runtime.connect({name: "knockknock"});

    port.onMessage.addListener(function getResp(response) {
        console.log("p " + response.source);

        if(response.end) {
            const timeEnd = performance.now();
            console.timeEnd('testConnect');
            var usec = (timeEnd-timeStart) / response.counter;
            setChildTextNode("resultsConnect", usec + "msec");
        }
    });


    for(var i = 0; i < 100; i++)
        {port.postMessage({counter: i, source:"page", payload:bigArray});}

    port.postMessage({counter: i, source:"page",  end:true });
    console.timeEnd('testConnect_SendFinished');



}
