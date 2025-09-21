const sensationalWords = ["shocking","unbelievable","breaking","exclusive","miracle","cure","urgent","must see","don't miss","conspiracy","hoax","fake","scam","exposed","secret","you won't believe"];
const sourceSignals = ["according to","source:","sources:","study","report","cdc","who","cnn","bbc","nyt","guardian","according"];

function analyzeText(text){
  const t = text.trim();
  if(!t) return null;
  const lower = t.toLowerCase();
  let score = 0;
  // sensational words
  sensationalWords.forEach(w=>{
    if(lower.includes(w)) score += 18;
  });
  // all-caps words proportion
  const words = t.split(/\s+/).filter(Boolean);
  const allCaps = words.filter(w=>w.length>1 && w===w.toUpperCase()).length;
  const capRatio = allCaps / Math.max(words.length,1);
  if(capRatio>0.15) score += Math.min(25, Math.round(capRatio*120));
  // punctuation
  const exclam = (t.match(/!/g)||[]).length;
  if(exclam>0) score += Math.min(18, exclam*6);
  // presence of numbers without source
  const numbers = (t.match(/\d{2,}/g)||[]).length;
  if(numbers>0) score += Math.min(18, numbers*6);
  // suspicious domain or unknown link
  if(t.match(/https?:\/\//i) && !t.match(/(nytimes|bbc|cnn|guardian|reuters|who|cdc|wikipedia|sciencedirect|nature|statista)/i)) score += 12;
  // check for source signals (decrease score)
  let hasSource=false;
  sourceSignals.forEach(s=>{ if(lower.includes(s)) hasSource=true; });
  if(hasSource) score -= 18;
  // clamp
  score = Math.max(0, Math.min(100, Math.round(score)));
  // classification
  let label="Unknown", color="";
  if(score>=60){ label="Likely Misinformation"; color="#e53e3e"; }
  else if(score>=30){ label="Possibly Misleading"; color="#d69e2e"; }
  else { label="Likely Reliable (but verify)"; color="#2f855a"; }
  // explanation bullets
  const reasons = [];
  if(sensationalWords.some(w=>lower.includes(w))) reasons.push("Contains sensational wording that often appears in misleading posts.");
  if(capRatio>0.15) reasons.push("High proportion of ALL-CAPS words — common in viral misleading posts.");
  if(exclam>0) reasons.push("Multiple exclamation marks — emotional tone.");
  if(numbers>0) reasons.push("Contains large numbers or numeric claims — verify exact source.");
  if(!hasSource) reasons.push("No credible source mentioned (e.g., official report or reputable news).");
  if(t.match(/https?:\/\//i)) reasons.push("Includes a link — check domain's credibility (unknown domain flagged).");
  // suggestions
  const suggestions = [
    "Search for the main claim keywords with trusted fact-checkers (e.g., Snopes, FactCheck.org, AltNews).",
    "Check whether reputable news sites or official agencies have reported this.",
    "If image is shared, do a reverse image search (Google Images / TinEye).",
    "Check publication date & authorship; suspicious recirculated old stories can be misleading."
  ];
  // create links for quick verification
  const query = encodeURIComponent(t.split(/\n/)[0].slice(0,200));
  const googleLink = https://www.google.com/search?q=${query}+fact+check;
  const duck = https://duckduckgo.com/?q=${query}+fact+check;
  return {score,label,color,reasons,suggestions,googleLink,duck};
}

document.getElementById("analyze").addEventListener("click", ()=>{
  const text = document.getElementById("claim").value;
  const out = analyzeText(text);
  const res = document.getElementById("result");
  if(!out){ alert("Please paste some text or a URL to analyze."); return;}
  res.classList.remove("hidden");
  document.getElementById("label").innerText = out.label;
  document.getElementById("score").innerText = out.score + "%";
  document.getElementById("score").style.background = out.color;
  document.getElementById("explanation").innerHTML = "<strong>Why:</strong><ul>" + out.reasons.map(r=>"<li>"+r+"</li>").join("") + "</ul>";
  document.getElementById("advice").innerHTML = "<strong>Quick checks:</strong><ul>" + out.suggestions.map(s=>"<li>"+s+"</li>").join("") + "</ul>";
  document.getElementById("searches").innerHTML = <strong>Quick searches:</strong> <a href="${out.googleLink}" target="_blank">Google fact-check</a> | <a href="${out.duck}" target="_blank">DuckDuckGo fact-check</a>;
});

document.getElementById("example").addEventListener("click", ()=>{
  document.getElementById("claim").value = "Breaking: Homemade herbal cure for diabetes reverses disease in millions! Read at unknownblog.example";
});

document.getElementById("clear").addEventListener("click", ()=>{
  document.getElementById("claim").value="";
  document.getElementById("result").classList.add("hidden");
});

document.getElementById("copyReport").addEventListener("click", ()=>{
  const label = document.getElementById("label").innerText || "";
  const score = document.getElementById("score").innerText || "";
  const explanation = document.getElementById("explanation").innerText || "";
  const advice = document.getElementById("advice").innerText || "";
  const text = VerifyQuick short report:\nStatus: ${label} (${score})\n${explanation}\n${advice};
  navigator.clipboard && navigator.clipboard.writeText(text).then(()=>alert("Copied report to clipboard."));
});

document.getElementById("downloadReport").addEventListener("click", ()=>{
  const label = document.getElementById("label").innerText || "";
  const score = document.getElementById("score").innerText || "";
  const explanation = document.getElementById("explanation").innerText || "";
  const advice = document.getElementById("advice").innerText || "";
  const text = VerifyQuick short report\nStatus: ${label} (${score})\n\n${explanation}\n\n${advice};
  const blob = new Blob([text], {type: "text/plain;charset=utf-8"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = "verifyquick_report.txt"; document.body.appendChild(a); a.click(); a.remove();
});