var CONTENT = {

  detection: {
    emoji: "🎧",
    title: "Detection Lab",
    subtitle: "Can the cradle tell a real cry from noise, even when it hears its own motor?",
    howto: [
      "<b>The big idea:</b> to hear quiet cries a cradle must be sensitive, but then it hears its own motor and may never stop. Listen-pause fixes that.",
      "Three cradles hear the <b>same pretend room</b>, built from real recorded cries (Kaggle) and real everyday noises (ESC-50).",
      "<b>Today's cradle</b> = the real ESP32 rule (threshold 200). <b>Sensitive plain</b> = the same rule with threshold 100. <b>Listen-pause</b> = threshold 100, and it pauses to listen while the motor is still.",
      "In the picture of rows, the red row is when real cries happened. A good cradle lights up with the red and goes dark soon after. A bad one stays on long after the cry (stuck rocking).",
      "In the table, <b>lower is better</b> in every column."
    ],
    tryThis: "open <b>settings_cradle.m</b> in <a href='{{MATLAB}}' target='_blank' rel='noopener'>MATLAB Online</a>, change <b>SELF_NOISE</b> from 150 to 0 and run <b>fig_detection</b>: Sensitive plain stops getting stuck. Then set <b>CRY_LEVEL</b> to 150 and watch Today's cradle miss cries.",
    blocks: [
      { type: "heading", text: "The pretend room" },
      { type: "figure", src: "room.png", caption: "Top: what the sensor reads over time (pink = a real cry). Bottom: how loud crying is compared with the rest of the time." },
      { type: "heading", text: "Three cradles, one room" },
      { type: "figure", src: "detection.png", caption: "Top: when each cradle rocked. Middle: wasted rocking and missed cries. Bottom: false starts per hour." },
      { type: "table", key: "detection", title: "The numbers for this one room" },
      { type: "text", style: "warn", html: "<b>Honest limits:</b> how loud a cry reads on the sensor (CRY_LEVEL) is an assumption until it is measured on the real cradle. Listen-pause only works if the motor is truly still during the pause: a servo that hums while holding still can fool the sensor. One room can be lucky, so see Research Results for the average of many rooms." }
    ]
  },

  response: {
    emoji: "🔔",
    title: "Smart Response",
    subtitle: "Music for fussing, rocking and an alert for crying, urgent repeats for long crying",
    howto: [
      "A pretend baby goes calm, fussing, calm, crying, calm, long crying, calm (about 11 minutes).",
      "The cradle chooses a level: <b>calm</b> = everything off, <b>fussing</b> = lullaby only, <b>crying</b> = gentle rocking and one alert, <b>long crying</b> = urgent alerts that repeat.",
      "Top picture: what the cradle hears. Middle: red = what the baby really did, green = what the cradle decided, dotted lines = alerts. Bottom: seconds in each decision; big numbers on the diagonal are correct decisions.",
      "A new level must last a few seconds before the cradle switches, and stepping down waits longer. This stops flicker and alert spam."
    ],
    tryThis: "in MATLAB Online open <b>settings_cradle.m</b>, set <b>RELEASE_S</b> to 3 and run <b>fig_response</b>: the cradle sends more alerts. Then set it back to 15.",
    blocks: [
      { type: "figure", src: "response.png", caption: "How the cradle chose between calm, fussing and crying." },
      { type: "table", key: "response_summary", title: "Summary" },
      { type: "table", key: "response_log", title: "What the cradle did, and when" },
      { type: "text", style: "warn", html: "<b>Honest limits:</b> fussing is the hardest level, because loud fussing and soft crying look alike to a loudness-only sensor. The pretend fussing is made from real cry clips at a lower loudness, which is an assumption." }
    ]
  },

  soothing: {
    emoji: "🌙",
    title: "Smart Soothing",
    subtitle: "The cradle tries different swing speeds and learns which one calms the baby fastest",
    howto: [
      "The pretend baby has a hidden favourite swing speed. The closer the cradle's speed, the faster the baby calms.",
      "<b>Fixed rocking</b> always uses 6 seconds per swing. <b>Random speed</b> picks any speed. <b>Self-learning</b> tries the speeds, remembers which calmed the baby fastest, and uses that more.",
      "Top picture: seconds to calm in each crying episode (lower is better). Middle: which speeds the learner tried; the tallest bar should be the baby's favourite. Bottom: the average of many random runs for four different favourites."
    ],
    tryThis: "in MATLAB Online set <b>FAVOURITE_S</b> to 6 in <b>settings_cradle.m</b> and run <b>fig_soothing</b>: fixed rocking is already perfect, so the learner ties or loses a little. That is the honest cost of learning.",
    blocks: [
      { type: "figure", src: "soothing.png", caption: "Can the cradle learn the best swing speed?" },
      { type: "table", key: "soothing", title: "Average seconds to calm in the last 20 episodes" },
      { type: "text", style: "warn", html: "<b>Toy baby model:</b> this is an assumption used for testing. It shows that the learning method works under that assumption. It does not show what real babies do, which would need a study with ethics approval." }
    ]
  },

  health: {
    emoji: "🩺",
    title: "Cradle Health",
    subtitle: "The cradle checks itself and tells you when something is wrong",
    howto: [
      "The cradle sends a <b>heartbeat</b> every 5 seconds and watches its own sensors.",
      "Top picture: one example. The pink band is when the fault was active, and the dotted line is the moment the cradle raised its alert.",
      "Middle: how often it noticed each fault in many random trials. Bottom: how many seconds it took, with margins of error.",
      "False alerts per hour (when nothing is broken) is shown in the bottom chart title."
    ],
    tryThis: "in MATLAB Online set <b>EXAMPLE_FAULT</b> to 'Sound sensor flatline' in <b>settings_cradle.m</b> and run <b>fig_health</b>: the cradle takes about a minute to notice, by design.",
    blocks: [
      { type: "figure", src: "health.png", caption: "How the cradle notices WiFi, sensor, servo and restart faults." },
      { type: "table", key: "health", title: "Detection rate and delay for each fault" },
      { type: "text", style: "warn", html: "<b>Honest limits:</b> the faults are injected into simulated signals. The servo check needs a motion sensor (for example an MPU6050), so that signal is simulated." }
    ]
  },

  results: {
    emoji: "📊",
    title: "Research Results",
    subtitle: "Every test repeated on many random rooms, with margins of error",
    howto: [
      "Each test is repeated on many random rooms, so one lucky room cannot fool anyone. Bars show the average, and the black lines show the 95% margin of error.",
      "Top-left: wasted rocking for each motor-noise level. Top-right: starts with no baby crying. Bottom: how loud a cry must be to be heard (lower is better).",
      "Read missed cries together with wasted rocking: a cradle stuck on all the time never misses a cry, but it is useless."
    ],
    tryThis: "in MATLAB Online change <b>RUNS_DET</b> to 10 in <b>settings_cradle.m</b> and run <b>fig_results</b>: with fewer rooms the margins of error get bigger.",
    blocks: [
      { type: "figure", src: "results.png", caption: "Averages over many random rooms." },
      { type: "table", key: "results", title: "Averages by motor-noise level" },
      { type: "table", key: "sweep", title: "Missed cries (%) by how loud a cry reads on the sensor" },
      { type: "heading", text: "The cry detector (machine learning)" },
      { type: "figure", src: "ml_detector.png", caption: "Left: what the detector decided on clips it never saw. Right: how well it works." },
      { type: "text", html: "<b>Machine-learning cry detector.</b> A Random Forest was trained to tell a baby cry from other sounds, using 457 Donate-a-Cry clips and 1960 everyday sounds from ESC-50 (the ESC-50 baby-cry clips were left out). It was tested on clips it had never seen, keeping clips from the same source together. It caught 82.9% of cries, 80.5% of its alerts were real cries, and it raised false alarms on 4.7% of other sounds. Always saying not a cry would already score 81.1% accuracy, so read accuracy together with the other bars. <b>Limits:</b> the cry and non-cry clips come from different collections, so part of the score may reflect recording differences, and it has not been tested on the real cradle. This is a first result." },
      { type: "text", style: "warn", html: "All results come from simulated rooms built from recorded sounds. They show how the methods behave under stated assumptions, not clinical results with babies." }
    ]
  },

  links: {
    emoji: "🔗",
    title: "Links and Data",
    subtitle: "Where the code, the graphs and the data come from",
    howto: [
      "The <b>code</b> lives in a repository, the <b>graphs</b> are made in MATLAB Online, and the <b>sounds</b> come from two public datasets.",
      "Only small loudness tables made from the audio are stored. The original audio files are not included."
    ],
    tryThis: "open the MATLAB Online link below: it is the tool that makes every graph on this site.",
    blocks: [
      { type: "heading", text: "Code" },
      { type: "text", html: "<b>Code repository:</b> <a href='{{REPO}}' target='_blank' rel='noopener'>{{REPO}}</a><br>The repository is private until the research paper is published, so the link shows a 404 page to anyone who has not been invited." },
      { type: "heading", text: "Graphs" },
      { type: "text", html: "<b>MATLAB Online:</b> <a href='{{MATLAB}}' target='_blank' rel='noopener'>{{MATLAB}}</a><br>Every graph on this site was made by a script in the repository folder <b>matlab</b>. MATLAB Online needs a free MathWorks account." },
      { type: "heading", text: "Data sources" },
      { type: "text", html: "1. <b>Infant Cry Audio Corpus</b> (Kaggle, uploaded by warcoder): kaggle.com/datasets/warcoder/infant-cry-audio-corpus. Licence: see the Kaggle page.<br>2. <b>ESC-50: Dataset for Environmental Sound Classification</b>: github.com/karolpiczak/ESC-50. K. J. Piczak, Proceedings of the 23rd ACM International Conference on Multimedia, Brisbane, 2015, DOI 10.1145/2733373.2806390. Free for non-commercial use." },
      { type: "heading", text: "How to repeat this work" },
      { type: "text", html: "1. Download both datasets.<br>2. Run <b>data/prepare_data.py</b> to make the loudness tables.<br>3. Upload the four CSV files and the scripts in <b>matlab</b> to MATLAB Online.<br>4. Run fig_room, fig_detection, fig_response, fig_soothing, fig_health and fig_results.<br>5. Put the pictures in <b>site/figures</b> and the CSV tables in <b>data/results</b>, then run <b>data/make_site_data.py</b>." },
      { type: "heading", text: "Safety" },
      { type: "text", style: "bad", html: "This is a research prototype, not a medical device. It has not been tested on babies. Never rely on it alone, never leave a baby unattended, and always place a baby on the back to sleep." }
    ]
  }

};