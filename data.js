var CRADLE_DATA = {
 "detection": [
  {
   "Setup": "Today's cradle",
   "FalseStartsPerHour": "18",
   "MissedCriesPct": "0",
   "StartDelaySeconds": "4.325",
   "RockingWhenCalmPct": "27.4916666666667"
  },
  {
   "Setup": "Sensitive plain",
   "FalseStartsPerHour": "6",
   "MissedCriesPct": "0",
   "StartDelaySeconds": "NaN",
   "RockingWhenCalmPct": "80.8083333333333"
  },
  {
   "Setup": "Listen-pause",
   "FalseStartsPerHour": "12",
   "MissedCriesPct": "0",
   "StartDelaySeconds": "0.783333333333333",
   "RockingWhenCalmPct": "4.85"
  }
 ],
 "response_summary": [
  {
   "RightLevelPct": "81.0522388059701",
   "Alerts": "3",
   "UrgentRepeats": "3"
  }
 ],
 "response_log": [
  {
   "TimeSeconds": "74",
   "WhatTheCradleDid": "Crying: rocking + ALERT"
  },
  {
   "TimeSeconds": "92",
   "WhatTheCradleDid": "Fussing: lullaby on"
  },
  {
   "TimeSeconds": "134",
   "WhatTheCradleDid": "Crying: rocking (alert already sent)"
  },
  {
   "TimeSeconds": "152",
   "WhatTheCradleDid": "Calm: everything off"
  },
  {
   "TimeSeconds": "166",
   "WhatTheCradleDid": "Fussing: lullaby on"
  },
  {
   "TimeSeconds": "170",
   "WhatTheCradleDid": "Crying: rocking + ALERT"
  },
  {
   "TimeSeconds": "300",
   "WhatTheCradleDid": "Calm: everything off"
  },
  {
   "TimeSeconds": "316",
   "WhatTheCradleDid": "Fussing: lullaby on"
  },
  {
   "TimeSeconds": "324",
   "WhatTheCradleDid": "Crying: rocking + ALERT"
  },
  {
   "TimeSeconds": "446",
   "WhatTheCradleDid": "LONG CRYING: urgent alert"
  },
  {
   "TimeSeconds": "507",
   "WhatTheCradleDid": "LONG CRYING: urgent alert"
  },
  {
   "TimeSeconds": "567",
   "WhatTheCradleDid": "LONG CRYING: urgent alert"
  },
  {
   "TimeSeconds": "629",
   "WhatTheCradleDid": "Calm: everything off"
  }
 ],
 "soothing": [
  {
   "FavouriteSeconds": "2",
   "Strategy": "Fixed rocking (6 s)",
   "Last20MeanSeconds": "121.2",
   "CI95": "1",
   "FoundBestSpeed": "-"
  },
  {
   "FavouriteSeconds": "2",
   "Strategy": "Random speed",
   "Last20MeanSeconds": "99.6",
   "CI95": "2.2",
   "FoundBestSpeed": "-"
  },
  {
   "FavouriteSeconds": "2",
   "Strategy": "Self-learning",
   "Last20MeanSeconds": "64.8",
   "CI95": "1.5",
   "FoundBestSpeed": "98 %"
  },
  {
   "FavouriteSeconds": "3",
   "Strategy": "Fixed rocking (6 s)",
   "Last20MeanSeconds": "106.1",
   "CI95": "1",
   "FoundBestSpeed": "-"
  },
  {
   "FavouriteSeconds": "3",
   "Strategy": "Random speed",
   "Last20MeanSeconds": "90.6",
   "CI95": "2",
   "FoundBestSpeed": "-"
  },
  {
   "FavouriteSeconds": "3",
   "Strategy": "Self-learning",
   "Last20MeanSeconds": "64",
   "CI95": "1.2",
   "FoundBestSpeed": "98 %"
  },
  {
   "FavouriteSeconds": "6",
   "Strategy": "Fixed rocking (6 s)",
   "Last20MeanSeconds": "61.1",
   "CI95": "1",
   "FoundBestSpeed": "-"
  },
  {
   "FavouriteSeconds": "6",
   "Strategy": "Random speed",
   "Last20MeanSeconds": "94.4",
   "CI95": "1.6",
   "FoundBestSpeed": "-"
  },
  {
   "FavouriteSeconds": "6",
   "Strategy": "Self-learning",
   "Last20MeanSeconds": "64.4",
   "CI95": "1",
   "FoundBestSpeed": "100 %"
  },
  {
   "FavouriteSeconds": "8",
   "Strategy": "Fixed rocking (6 s)",
   "Last20MeanSeconds": "91.1",
   "CI95": "1",
   "FoundBestSpeed": "-"
  },
  {
   "FavouriteSeconds": "8",
   "Strategy": "Random speed",
   "Last20MeanSeconds": "112.7",
   "CI95": "2",
   "FoundBestSpeed": "-"
  },
  {
   "FavouriteSeconds": "8",
   "Strategy": "Self-learning",
   "Last20MeanSeconds": "66.4",
   "CI95": "1.2",
   "FoundBestSpeed": "100 %"
  }
 ],
 "health": [
  {
   "Fault": "Sound sensor flatline",
   "DetectedPct": "100",
   "MeanDelaySeconds": "59",
   "CI95": "0"
  },
  {
   "Fault": "Sound sensor stuck high",
   "DetectedPct": "100",
   "MeanDelaySeconds": "59",
   "CI95": "0"
  },
  {
   "Fault": "Servo not moving",
   "DetectedPct": "100",
   "MeanDelaySeconds": "56.9",
   "CI95": "13.3"
  },
  {
   "Fault": "WiFi drop",
   "DetectedPct": "100",
   "MeanDelaySeconds": "12.7",
   "CI95": "0.4"
  },
  {
   "Fault": "ESP32 restart",
   "DetectedPct": "100",
   "MeanDelaySeconds": "13.8",
   "CI95": "0.4"
  }
 ],
 "results": [
  {
   "MotorNoise": "0",
   "Setup": "Today's cradle",
   "FalseStartsPerHour": "12",
   "MissedCriesPct": "0",
   "StartDelaySeconds": "6.3",
   "RockingWhenCalmPct": "21.6"
  },
  {
   "MotorNoise": "0",
   "Setup": "Sensitive plain",
   "FalseStartsPerHour": "15",
   "MissedCriesPct": "0",
   "StartDelaySeconds": "3.9",
   "RockingWhenCalmPct": "25.5"
  },
  {
   "MotorNoise": "0",
   "Setup": "Listen-pause",
   "FalseStartsPerHour": "12",
   "MissedCriesPct": "1.7",
   "StartDelaySeconds": "6.6",
   "RockingWhenCalmPct": "4.6"
  },
  {
   "MotorNoise": "80",
   "Setup": "Today's cradle",
   "FalseStartsPerHour": "12",
   "MissedCriesPct": "0",
   "StartDelaySeconds": "6.3",
   "RockingWhenCalmPct": "21.9"
  },
  {
   "MotorNoise": "80",
   "Setup": "Sensitive plain",
   "FalseStartsPerHour": "14.6",
   "MissedCriesPct": "0",
   "StartDelaySeconds": "4",
   "RockingWhenCalmPct": "25.9"
  },
  {
   "MotorNoise": "80",
   "Setup": "Listen-pause",
   "FalseStartsPerHour": "12",
   "MissedCriesPct": "1.7",
   "StartDelaySeconds": "6.6",
   "RockingWhenCalmPct": "4.6"
  },
  {
   "MotorNoise": "160",
   "Setup": "Today's cradle",
   "FalseStartsPerHour": "11.6",
   "MissedCriesPct": "0",
   "StartDelaySeconds": "6.3",
   "RockingWhenCalmPct": "22.3"
  },
  {
   "MotorNoise": "160",
   "Setup": "Sensitive plain",
   "FalseStartsPerHour": "4.4",
   "MissedCriesPct": "0",
   "StartDelaySeconds": "4.8",
   "RockingWhenCalmPct": "66.6"
  },
  {
   "MotorNoise": "160",
   "Setup": "Listen-pause",
   "FalseStartsPerHour": "12",
   "MissedCriesPct": "1.7",
   "StartDelaySeconds": "6.6",
   "RockingWhenCalmPct": "4.6"
  }
 ],
 "sweep": [
  {
   "CryLevel": "100",
   "MissedToday": "48.8888888888889",
   "MissedSensitive": "0",
   "MissedListenPause": "13.3333333333333",
   "CI_Today": "16.4006022171876",
   "CI_Sensitive": "0",
   "CI_ListenPause": "10.6688886574556"
  },
  {
   "CryLevel": "150",
   "MissedToday": "11.1111111111111",
   "MissedSensitive": "0",
   "MissedListenPause": "4.44444444444444",
   "CI_Today": "10.4117692190907",
   "CI_Sensitive": "0",
   "CI_ListenPause": "5.93562169770544"
  },
  {
   "CryLevel": "200",
   "MissedToday": "2.22222222222222",
   "MissedSensitive": "0",
   "MissedListenPause": "2.22222222222222",
   "CI_Today": "4.35555555555556",
   "CI_Sensitive": "0",
   "CI_ListenPause": "4.35555555555556"
  },
  {
   "CryLevel": "250",
   "MissedToday": "0",
   "MissedSensitive": "0",
   "MissedListenPause": "0",
   "CI_Today": "0",
   "CI_Sensitive": "0",
   "CI_ListenPause": "0"
  },
  {
   "CryLevel": "300",
   "MissedToday": "0",
   "MissedSensitive": "0",
   "MissedListenPause": "0",
   "CI_Today": "0",
   "CI_Sensitive": "0",
   "CI_ListenPause": "0"
  },
  {
   "CryLevel": "400",
   "MissedToday": "0",
   "MissedSensitive": "0",
   "MissedListenPause": "0",
   "CI_Today": "0",
   "CI_Sensitive": "0",
   "CI_ListenPause": "0"
  }
 ]
};
