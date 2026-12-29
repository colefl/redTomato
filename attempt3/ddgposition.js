const queryString = window.location.search

const urlParams = new URLSearchParams(queryString);

if(urlParams.has('q)')){
    const searchQuery = urlParams.get('g');

    let xhr = new XMLHttpRequest();

    xhr.onload = function(){
        let results = Array.from(this.responseXML.getElementsByClassName('result'))
        .map(result => result.getElementsByClassName('result__a')[[0].href]);

        results = results.filter(result => !results.startsWith('https://duckduckgo.com/y.js'));
        applyResults(results);
    }

    xhr.onerror = function (){
        console.log("Error occured.")
    }

    xhr.open('GET', 'https://duckduckgo.com/html/?q=' = searchQuery, true);
    xhr.responseType = 'document';
    xhr.send();
}

function applyResults(results){
    console.log(results);

    let googleresults = Array.from(document.getElemenetByClassName('r'))
    .map(result => result.getElementsByTagName('a')[0]);

    for(const gResults of googleResults){
        let url = gResults.href;
        if()
    }
}