const { onValueWritten } = require("firebase-functions/v2/database");
const { initializeApp } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");

initializeApp();
const db = getDatabase();

const DEFAULT_CRITERIA = {
  production: [
    { name: "Dance Performance and Execution", max: 30, judgeIndex: 0 },
    { name: "Stage Presence and Projection", max: 25, judgeIndex: 0 },
    { name: "Candidate Introduction and Delivery", max: 20, judgeIndex: 1 },
    { name: "Deportment and Bearing", max: 15, judgeIndex: 1 },
    { name: "Overall Presentation", max: 10, judgeIndex: 2 }
  ],
  professional: [
    { name: "Accuracy and Relevance of Profession", max: 25, judgeIndex: 0 },
    { name: "Costume and Professional Attire", max: 25, judgeIndex: 0 },
    { name: "Props and Accessories", max: 15, judgeIndex: 1 },
    { name: "Creativity and Presentation", max: 20, judgeIndex: 1 },
    { name: "Bearing, Confidence, and Deportment", max: 15, judgeIndex: 2 }
  ]
};

function valuesOf(value) {
  if (Array.isArray(value)) return value.filter(Boolean);
  return Object.values(value || {}).filter(Boolean);
}
function rankCompetition(items) {
  let rank = 0;
  let previous = null;
  items.forEach((item, index) => {
    const score = Number(item.score).toFixed(2);
    if (index === 0 || score !== previous) rank = index + 1;
    item.rank = rank;
    previous = score;
  });
  return items;
}
function scoreContribution(scoreMap, criteria) {
  return valuesOf(criteria).reduce((total, criterion, index) => {
    return total + (Number(scoreMap?.[index]) || 0);
  }, 0);
}
function sortRank(items) {
  return rankCompetition(items.sort((a, b) => b.score - a.score || Number(a.no) - Number(b.no)));
}

async function rebuildDivision(division) {
  if (!["mr", "ms"].includes(division)) return;
  const [cfgSnap, submissionsSnap, showSnap] = await Promise.all([
    db.ref("cfg").once("value"),
    db.ref(`privateSubmissions/${division}`).once("value"),
    db.ref("show").once("value")
  ]);
  if (showSnap.val() === false) {
    await db.ref(`publicResults/${division}`).remove();
    return;
  }
  const cfg = cfgSnap.val() || {};
  const submissions = submissionsSnap.val() || {};
  const candidates = valuesOf(cfg[division]).filter(candidate => !candidate.disqualified);
  const judges = valuesOf(cfg.judges).filter(judge => judge.division === division && judge.uid);
  const criteria = cfg.criteria || DEFAULT_CRITERIA;
  const awards = {};

  for (const award of ["production", "professional"]) {
    const rows = [];
    for (const candidate of candidates) {
      let earned = 0;
      let judgeCount = 0;
      judges.forEach(judge => {
        const sheet = submissions[judge.uid];
        const scoreMap = sheet?.scores?.[candidate.id]?.[award];
        if (scoreMap) {
          earned += scoreContribution(scoreMap, criteria[award] || DEFAULT_CRITERIA[award]);
          judgeCount += 1;
        }
      });
      if (judgeCount > 0) {
        rows.push({
          id: candidate.id,
          no: Number(candidate.no),
          name: candidate.name,
          photo: candidate.photo || null,
          score: earned,
          avg: earned,
          n: judgeCount,
          judgeCount
        });
      }
    }
    awards[award] = { rows: sortRank(rows) };
  }

  const topItems = [];
  for (const candidate of candidates) {
    let earned = 0;
    let submittedAwardSheets = 0;
    judges.forEach(judge => {
      const sheet = submissions[judge.uid];
      for (const award of ["production", "professional"]) {
        const scoreMap = sheet?.scores?.[candidate.id]?.[award];
        if (scoreMap) {
          earned += scoreContribution(scoreMap, criteria[award] || DEFAULT_CRITERIA[award]);
          submittedAwardSheets += 1;
        }
      }
    });
    if (submittedAwardSheets > 0) {
      topItems.push({
        id: candidate.id,
        no: Number(candidate.no),
        name: candidate.name,
        photo: candidate.photo || null,
        score: earned / 2,
        avg: earned / 2,
        submitted: submittedAwardSheets
      });
    }
  }
  const rankedTop = sortRank(topItems);
  const cutoffRank = rankedTop.slice(0, 5).at(-1)?.rank;
  const top5 = cutoffRank === undefined ? [] : rankedTop.filter(item => item.rank <= cutoffRank);
  const submittedCount = judges.filter(judge => !!submissions[judge.uid]).length;
  const final = judges.length === 3 && submittedCount === 3;

  await db.ref(`publicResults/${division}`).set({
    awards,
    top5,
    submittedCount,
    final,
    updatedAt: Date.now()
  });
}

exports.refreshPublicResultsOnSubmission = onValueWritten(
  "/privateSubmissions/{division}/{uid}",
  async event => rebuildDivision(event.params.division)
);

exports.refreshPublicResultsOnCandidateRoster = onValueWritten(
  "/cfg/{division}",
  async event => {
    if (["mr", "ms"].includes(event.params.division)) {
      await rebuildDivision(event.params.division);
    }
  }
);

exports.refreshPublicResultsOnJudgeAssignments = onValueWritten(
  "/cfg/judges",
  async () => {
    await Promise.all([rebuildDivision("mr"), rebuildDivision("ms")]);
  }
);

exports.refreshPublicResultsOnCriteria = onValueWritten(
  "/cfg/criteria",
  async () => {
    await Promise.all([rebuildDivision("mr"), rebuildDivision("ms")]);
  }
);

exports.refreshPublicResultsOnVisibility = onValueWritten(
  "/show",
  async event => {
    const visible = event.data.after.val() !== false;
    if (!visible) {
      await Promise.all([
        db.ref("publicResults/mr").remove(),
        db.ref("publicResults/ms").remove()
      ]);
    } else {
      await Promise.all([rebuildDivision("mr"), rebuildDivision("ms")]);
    }
  }
);
