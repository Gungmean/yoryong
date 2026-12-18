"use strict";

function lessonEntry(id) {
  const lesson = scienceLessons[id];
  return `<details class="lesson-entry"><summary>${scholars[id][0]}의 노트 · ${lesson.topic}</summary>
    <p class="small">${lesson.curriculum}</p>${lesson.note.map(paragraph => `<p>${paragraph}</p>`).join("")}</details>`;
}

function careerNotes(course) {
  return `<div class="career-notes"><p class="small">2022 개정 · ${course.subject} · ${course.codes}</p>
    ${course.notes.map(note => `<p>${note}</p>`).join("")}</div>`;
}

function openCareerCourse(id, journalBack) {
  const course = careerScience[id];
  const returnToJournal = () => {
    showQuest();
    panelBack = journalBack;
    const button = $("panel").querySelector(`[data-career="${id}"]`);
    button.closest("details").open = true;
    button.focus();
  };
  show("quest", course.subject, `<section aria-labelledby="career-topic">
    <h3 id="career-topic" class="collection-heading">${course.topic}</h3>
    ${careerNotes(course)}
    ${course.practice.map((_, i) => `<button class="rowbtn" data-career-practice="${i}">자료 해석 ${i + 1}</button>`).join("")}
    <button class="rowbtn" id="career-journal">모험 일지로 돌아가기</button></section>`);
  panelBack = returnToJournal;
  $("career-journal").onclick = returnToJournal;
  for (const button of $("panel").querySelectorAll("[data-career-practice]")) {
    button.onclick = () => {
      const i = Number(button.dataset.careerPractice);
      const question = course.practice[i];
      const review = () => {
        openCareerCourse(id, journalBack);
        $("panel").querySelector(`[data-career-practice="${i}"]`).focus();
      };
      studyQuestion({title:course.subject + " · 자료 해석 " + (i + 1), art:"hero", question, course}, () => {
        show("quiz", course.subject, `<p class="quiz-question">${question.why}</p>
          <button class="rowbtn" id="career-review">과목 노트로 돌아가기</button>`);
        $("career-review").onclick = review;
        panelBack = review;
      });
      panelBack = review;
    };
  }
}

function studyQuestion({ title, art, question, lessonId, course }, onCorrect) {
  const choices = question.choices.map((choice, i) =>
    `<button class="opt" data-answer="${i}"><kbd>${i+1}</kbd>${choice}</button>`).join("");
  const extra = course ? `<details class="lesson-entry"><summary>${course.subject} 노트</summary>${careerNotes(course)}</details>`
    : lessonId == null ? "" : lessonEntry(lessonId);
  show("quiz", title, `<div class="conversation"><img class="portrait" src="${portraitPath(art)}" alt="">
    <div><p class="quiz-question">${question.prompt}</p></div></div>
    ${choices}<p class="quiz-note" role="status"></p>${extra}`);
  $("panel").querySelectorAll("[data-answer]").forEach(button => {
    button.onclick = () => {
      const index = Number(button.dataset.answer);
      if (index === question.answer) {
        playEffect("correct");
        onCorrect();
      } else {
        playEffect("wrong");
        button.classList.add("reconsider");
        button.focus({ preventScroll: true });
        $("panel").querySelector(".quiz-note").textContent =
          Array.isArray(question.hint) ? question.hint[index] : question.hint;
      }
    };
  });
}

const classroomWardMarks = [72, 35], rooftopWardMarks = [80, 60, 38, 18];
const careerWardQuestions = [
  [careerScience[0].practice[1], careerScience[1].practice[1]],
  [careerScience[2].practice[1], careerScience[3].practice[1]],
  [null, careerScience[4].practice[1]],
  [careerScience[6].practice[0], null],
  [null, careerScience[5].practice[1], null, careerScience[7].practice[1]],
];
const wardThresholds = kind => kind === 4 ? rooftopWardMarks : classroomWardMarks;
const nextWard = boss => (boss.openStudy ?? -1) + 1;
const studyFloor = boss => Math.floor(boss.max * (wardThresholds(boss.kind)[nextWard(boss)] ?? 0) / 100);
const wardTechniques = [
  "홍염 사과 낙하", "정지한 시계", "황금의 평형추", "자수정 원소진",
  "새싹의 용틀임", "황금 날개 군무", "대륙판 충돌", "내핵 공명",
];
const wardChoreography = [
  // Time to launch, distance travelled, lift and sprite frame.
  { line: "사과가 떨어질 자리는 정해졌네.", impact: 2.38, flight: .72, tail: 1.40, shake: 12, pause: .105,
    stride: 108, rise: 60, aim: 126, poses: [[0,0,0,0],[.18,.04,0,2],[.48,.64,5,1],[.72,.89,0,4],[.91,1,26,5],[1,1,13,6]] },
  { line: "시계가 멈추는 바로 그 순간이야.", impact: 2.34, flight: .78, tail: 1.42, shake: 3, pause: .118,
    stride: 87, rise: 26, aim: 88, poses: [[0,0,0,0],[.20,.07,0,1],[.55,.87,19,4],[.77,1,27,5],[.94,1,27,5],[1,1,25,6]] },
  { line: "저울을 맞추면 틈이 드러납니다.", impact: 2.38, flight: .73, tail: 1.42, shake: 8, pause: .072,
    stride: 96, rise: 17, aim: 56, poses: [[0,0,0,0],[.18,.09,0,2],[.46,.61,0,1],[.69,1,0,4],[.88,.92,0,5],[1,.97,7,6]] },
  { line: "원소들은 제자리를 알고 있지.", impact: 2.16, flight: .66, tail: 1.36, shake: 5, pause: .048,
    stride: 120, rise: 30, aim: 69, poses: [[0,0,0,0],[.17,.05,0,2],[.43,.48,7,1],[.72,.81,18,4],[.87,.97,8,5],[1,1,0,6]] },
  { line: "뿌리야, 발밑부터 뻗어라.", impact: 2.48, flight: .79, tail: 1.63, shake: 8, pause: .063,
    stride: 87, rise: -16, aim: 20, poses: [[0,0,0,0],[.18,.08,0,2],[.48,.79,4,1],[.66,1,0,4],[.86,.95,0,7],[1,.95,0,6]] },
  { line: "자, 날개를 펴고 바람을 타렴.", impact: 2.40, flight: .83, tail: 1.56, shake: 4, pause: .036,
    stride: 142, rise: 37, aim: 79, poses: [[0,0,0,0],[.18,.14,0,2],[.43,.42,9,1],[.65,.77,46,4],[.86,.95,69,5],[1,1,53,6]] },
  { line: "두 판이 맞닿는 곳을 보게.", impact: 2.49, flight: .76, tail: 1.66, shake: 13, pause: .110,
    stride: 119, rise: -14, aim: 22, poses: [[0,0,0,0],[.19,.06,0,2],[.48,.54,4,1],[.68,.78,29,4],[.89,1,43,5],[1,1,0,7]] },
  { line: "파동이 돌아온다. 지금이다!", impact: 2.44, flight: .85, tail: 1.69, shake: 9, pause: .075,
    stride: 112, rise: -10, aim: 25, poses: [[0,0,0,0],[.20,.07,0,2],[.45,.62,6,1],[.70,1,0,5],[.87,.88,0,6],[1,.95,0,7]] },
];

function wardClosed(boss) {
  return boss.boss && boss.hp > 0 && boss.hp <= studyFloor(boss);
}

const wardPrimed = boss => boss.boss && boss.readyWard === nextWard(boss) && wardClosed(boss);

// Rates follow real time so lingering over a choice never stalls the recovery ramp.
let battleRate = 1;
function advanceBattleRate(dt, reading) {
  const target = reading ? .07 : 1;
  battleRate += (target - battleRate) * (1 - Math.exp(-dt * (reading ? 16 : 6)));
  if (Math.abs(target - battleRate) < .001) battleRate = target;
  return battleRate;
}

const wardTimeLimit = 16, wardRetryDelay = 4;
let wardAttempt = null;

function updateWardTimer(dt) {
  const attempt = wardAttempt;
  attempt.time = Math.max(0, attempt.time - dt);
  if (attempt.time < .001) attempt.time = 0;
  const seconds = Math.ceil(attempt.time);
  const timer = $("ward-seconds");
  if (timer.textContent !== seconds + "초") timer.textContent = seconds + "초";
  $("ward-question").style.setProperty("--ward-time", attempt.time / wardTimeLimit);
  $("ward-question").classList.toggle("urgent", seconds <= 5);
  if (!attempt.time) {
    attempt.boss.studyRetry = wardRetryDelay;
    player.inv = Math.max(player.inv, .55);
    closePanel();
    playEffect("wrong");
    notify("시간 초과 · 보스의 공격을 피하면 다시 기회가 옵니다.");
    statusBars();
  }
}

function challengeWard(boss) {
  const round = nextWard(boss);
  const stages = bossStudies[boss.kind];
  const question = careerWardQuestions[boss.kind][round] ?? stages[round][1];
  contactPause = 0;
  boss.wardBreak = 0;
  wardAttempt = { boss, time: wardTimeLimit };
  const field = $("ward-question");
  beginPanel("ward", field);
  $("ward-layer").textContent = "보호막 " + (round + 1) + " / " + stages.length;
  $("ward-prompt").textContent = question.prompt;
  $("ward-hint").textContent = "";
  $("ward-answers").innerHTML = question.choices.map((choice, i) =>
    `<button data-answer="${i}"><kbd>${i + 1}</kbd><span>${choice}</span></button>`).join("");
  const choices = field.querySelectorAll("[data-answer]");
  for (const [index, button] of choices.entries()) {
    button.onclick = () => {
      if (wardAttempt?.boss !== boss || !wardAttempt.time) return;
      if (index !== question.answer) {
        playEffect("wrong");
        button.disabled = true;
        $("ward-hint").textContent = "−3초 · " + question.hint;
        field.querySelector("button:not(:disabled)")?.focus({preventScroll:true});
        updateWardTimer(3);
        return;
      }
      boss.readyWard = round;
      closePanel();
      playEffect("correct");
      notify("정답 · " + question.why, 6500);
      statusBars();
      save();
    };
  }
  updateWardTimer(0);
  field.hidden = false;
  field.scrollTop = 0;
  choices[0]?.focus({preventScroll:true});
}

function refreshScholarUltimate(boss) {
  const button = $("scholar-ultimate");
  button.hidden = !boss || !wardPrimed(boss) || Boolean(boss.wardCast) || Boolean(modal);
  if (button.hidden) return;
  const [id] = bossStudies[boss.kind][boss.readyWard];
  const name = wardTechniques[id];
  if ($("ultimate-name").textContent !== name) $("ultimate-name").textContent = name;
}

let wardCinematic = null;

function castScholarUltimate() {
  const boss = foes.find(wardPrimed);
  if (modal || wardCinematic || !boss) return;
  const [id] = bossStudies[boss.kind][boss.readyWard];
  const direction = Math.sign(boss.x - player.x) || player.face;
  const stage = wardChoreography[id];
  let spawn = clamp(player.x - direction * 47, 30, worldWidth - 30);
  if (Math.abs(spawn - player.x) < 32) spawn = clamp(player.x + direction * 47, 30, worldWidth - 30);
  const forwardRoom = (boss.x - spawn) * direction - boss.half - 26;
  const backRoom = direction > 0 ? spawn - 30 : worldWidth - 30 - spawn;
  const stride = forwardRoom >= 38 ? Math.min(forwardRoom, stage.stride)
    : -Math.min(backRoom, stage.stride * .53);
  const cast = {id, direction, boss, stage, spawn, stride, elapsed:0, freeze:0,
    launch:stage.impact - stage.flight, end:stage.impact + stage.tail};

  boss.warn = 0;
  boss.plan = null;
  boss.rush = null;
  boss.action = 0;
  boss.bolts.length = 0;
  bossZones.length = 0;
  shots = shots.filter(shot => !shot.team);
  contactPause = 0;
  shake = 0;
  player.vx = player.dash = player.buffer = player.swing = 0;
  player.face = direction;
  player.castTime = .42;
  boss.wardCast = wardCinematic = cast;
  setWardDialogue(cast);
  playEffect("doubleJump", .36);
  statusBars();
  $("world").focus({preventScroll:true});
}

function resolveWardImpact(cast) {
  const {boss, id, direction, stage} = cast;
  boss.wardCast = null;
  boss.openStudy = boss.readyWard;
  boss.readyWard = null;
  boss.wardBreak = .65;
  boss.time = 1;
  player.inv = Math.max(player.inv, 1.1);
  const quiet = quietCombat();
  playEffect(skillSounds[id].impact, quiet ? .54 : 1.25);
  if (!quiet) playEffect("phase", .54);
  hitFoe(boss, Math.ceil((boss.hp - studyFloor(boss)) * .22), id, direction, true);
  if (!quiet) {
    shake = stage.shake;
    cast.freeze = stage.pause;
  }
  statusBars();
  save();
}

function stepWardCinematic(dt) {
  const cast = wardCinematic;
  if (cast.freeze > 0) {
    cast.freeze -= dt;
    return;
  }
  const previous = cast.elapsed;
  cast.elapsed = Math.min(cast.end, previous + dt);
  clock += dt;
  player.castTime = Math.max(0, .42 - cast.elapsed);
  shake = Math.max(0, shake - dt * 21);
  if (previous < cast.launch && cast.elapsed >= cast.launch) playEffect(skillSounds[cast.id].cast);
  if (previous < cast.stage.impact && cast.elapsed >= cast.stage.impact) resolveWardImpact(cast);
  if (cast.elapsed > cast.stage.impact) cast.boss.wardBreak = Math.max(0, .65 - (cast.elapsed - cast.stage.impact));

  if (!quietCombat()) {
    const left = wardCameraTarget(cast);
    const view = W / wardZoom(cast);
    const margin = (W - view) / 2;
    cameraFollowX = view >= worldWidth ? (worldWidth - W) / 2
      : clamp(cameraFollowX + (left - cameraFollowX) * (1 - Math.exp(-dt * 10)), -margin, worldWidth - W + margin);
  }
  if (cast.elapsed >= cast.end) {
    wardCinematic = null;
    player.castTime = 0;
    battleRate = 1;
    if (!cast.boss.dying) notify("보호막 파괴 · 지금 공격하세요!");
    statusBars();
  }
}
