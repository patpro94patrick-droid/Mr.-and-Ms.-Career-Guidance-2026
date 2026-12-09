const fs = require("fs");
const vm = require("vm");
const assert = require("assert");

const source = fs.readFileSync(require.resolve("../app.js"), "utf8");
const node = { textContent: "", className: "", innerHTML: "", value: "", classList: { toggle() {} } };
const context = {
  console, window: { FIREBASE_CONFIG: {} },
  document: { querySelector: () => node, body: { classList: { toggle() {} } } },
  addEventListener() {}, setInterval() {}, confirm: () => true, alert() {},
  localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
  Date, JSON, Number, String, Object, Array, Math, Set, Map
};
vm.createContext(context);
vm.runInContext(source, context);

vm.runInContext(`
S.cfg = {
  judges: [
    { uid: "mr1", name: "Mr Judge 1", division: "mr", divisionJudgeIndex: 0 },
    { uid: "mr2", name: "Mr Judge 2", division: "mr", divisionJudgeIndex: 1 },
    { uid: "mr3", name: "Mr Judge 3", division: "mr", divisionJudgeIndex: 2 },
    { uid: "ms1", name: "Ms Judge 1", division: "ms", divisionJudgeIndex: 0 },
    { uid: "ms2", name: "Ms Judge 2", division: "ms", divisionJudgeIndex: 1 },
    { uid: "ms3", name: "Ms Judge 3", division: "ms", divisionJudgeIndex: 2 }
  ],
  mr: { c1: { id: "c1", no: 1, name: "Mr Candidate 1" } },
  ms: { c2: { id: "c2", no: 1, name: "Ms Candidate 1" } }
};
DIVISION_JUDGE_INDEX = 0;
const goodDraft = {
  c1: {
    production: { 0: 30, 1: 25 },
    professional: { 0: 25, 1: 25 }
  }
};
if (!sheetComplete(goodDraft, candidates("mr"))) throw new Error("Assigned-criteria completeness failed");
if (countFilled(goodDraft, candidates("mr")) !== 4) throw new Error("Assigned-criteria progress count failed");
goodDraft.c1.production[1] = "";
if (sheetComplete(goodDraft, candidates("mr"))) throw new Error("Missing assigned score was accepted");
goodDraft.c1.production[1] = 26;
if (sheetComplete(goodDraft, candidates("mr"))) throw new Error("Out-of-range assigned score was accepted");
if (criterionTotal({0: 30, 1: 25}, "production") !== 55) throw new Error("Assigned score contribution total failed");

const ties = competitionRanks([{avg: 80}, {avg: 80}, {avg: 70}]);
if (ties.map(x => x.rank).join(",") !== "1,1,3") throw new Error("Competition ranking failed");

S.publicResults = {
  mr: { awards: { production: { rows: [{id:"c1",name:"Mr Candidate 1",avg:55,n:3,rank:1}] } }, top5: [{id:"c1",name:"Mr Candidate 1",avg:80,submitted:6,rank:1}], submittedCount: 3, final: true },
  ms: { awards: { production: { rows: [{id:"c2",name:"Ms Candidate 1",avg:42,n:2,rank:1}] } }, top5: [{id:"c2",name:"Ms Candidate 1",avg:42,submitted:3,rank:1}], submittedCount: 2, final: false }
};
if (aggregate("mr","production")[0].name !== "Mr Candidate 1") throw new Error("Mr board lookup failed");
if (aggregate("ms","production")[0].name !== "Ms Candidate 1") throw new Error("Ms board lookup failed");
if (divisionTop5("mr")[0].name === divisionTop5("ms")[0].name) throw new Error("Division Top 5 mixed candidates");
S.submissions = { mr: {
  mr1:{scores:{c1:{production:{0:30,1:25},professional:{0:25,1:25}}}},
  mr2:{scores:{c1:{production:{2:20,3:15},professional:{2:15,3:20}}}},
  mr3:{scores:{c1:{production:{4:10},professional:{4:15}}}}
}, ms:{} };
const adminRows = adminConsolidated("mr");
if (adminRows[0].production !== 100 || adminRows[0].professional !== 100) throw new Error("Admin consolidated scoring failed");
`, context);

console.log("PASS: assigned-criteria completeness, score range, score contribution totals, competition ties (1,1,3), and independent division data.");
