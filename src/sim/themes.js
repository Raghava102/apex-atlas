// hill: relief away from the road. side: 1 drives on the left, -1 on the right.
export const themes={
  tokyo:{ground:[0x23262b,0x2b2e33],rock:0x2b2e33,hill:0,deck:13,build:'tower',lamps:38,fog:.00115,backdrop:0,wet:.55,side:1,tree:'spread',density:.1},
  cedar:{water:1,view:1,vista:{foot:190,peak:900,snow:560,white:1},wet:.5,shrub:1,stone:1,bank:7,ground:[0x33492a,0x41542f],rock:0x5a5a50,hill:42,tree:'cedar',mixTree:'spread',density:2.1,fog:.0011,backdrop:260,falls:2,side:1},
  plains:{shrub:.3,stone:.05,ground:[0x5d7a38,0x74873f],rock:0x837a58,hill:9,tree:'broad',density:.7,fog:.00055,backdrop:50,side:-1},
  fens:{shrub:.25,ground:[0x6a8a3a,0x7d9444],rock:0x837a58,hill:2,tree:'broad',density:.16,fog:.0006,backdrop:14,side:1},
  heath:{vista:{foot:36,peak:60},wet:.15,shrub:.7,stone:.05,ground:[0x5a6a38,0x7a6f4a],rock:0x8a8062,hill:3,tree:'cedar',mixTree:'euca',density:1.9,fog:.0008,backdrop:30,side:-1},
  nilgiri:{water:1,view:1,vista:{foot:210,peak:620},wet:.5,shrub:.9,stone:.9,bank:8,ground:[0x3f6a2c,0x5d8434],rock:0x7a5a3c,hill:50,tree:'euca',mixTree:'broad',density:1.8,fog:.0013,backdrop:320,falls:2,side:1},
  ghat:{water:1,view:1,vista:{foot:190,peak:480},wet:.5,shrub:1,stone:1,bank:8,ground:[0x47682f,0x6d7f3b],rock:0x8a5a3a,hill:42,tree:'broad',mixTree:'spread',density:2,fog:.0011,backdrop:260,falls:3,side:1},
  ladakh:{vista:{foot:240,peak:1700,snow:640},stone:1.2,bank:8,ground:[0x9a8466,0xb09a78],rock:0x7d6a55,hill:90,tree:'rock',density:.4,fog:.00042,backdrop:620,snow:1,side:1},
  dust:{shrub:.12,ground:[0x9a8a58,0x86904c],rock:0x9c8a60,hill:4,tree:'broad',mixTree:'euca',density:.34,fog:.0009,backdrop:0,low:true,side:1},
  coast:{shrub:.45,ground:[0x7f8b46,0xa3945a],rock:0xa3945a,hill:4,tree:'palm',mixTree:'broad',density:.55,fog:.0007,backdrop:0,water:1,side:1},
  city:{ground:[0x5c6048,0x6c6a58],rock:0x77705f,hill:1,tree:'palm',mixTree:'broad',density:.2,build:'block',lamps:44,fog:.0009,backdrop:60,water:1,side:1},
  prairie:{shrub:.3,ground:[0x8f8a4c,0xa59a5c],rock:0x9a8a60,hill:5,tree:'broad',density:.1,fog:.0005,backdrop:30,lamps:60,side:-1},
  salt:{ground:[0xe6e2d8,0xf0ede6],rock:0xe0dace,hill:0,density:0,fog:.00028,backdrop:90,flat:true,side:1},
  pine:{vista:{foot:110,peak:260},wet:.3,shrub:1,stone:.35,bank:2,ground:[0x3c5a2c,0x4e6a32],rock:0x5b5a4c,hill:32,tree:'cedar',mixTree:'broad',density:2.3,fog:.0009,backdrop:110,falls:1,side:-1},
  azur:{vista:{foot:240,peak:760},shrub:.4,stone:.6,bank:5,ground:[0x7d7a50,0x968a62],rock:0xa89a7c,hill:40,tree:'palm',density:.22,build:'riviera',lamps:60,fog:.0006,backdrop:300,water:1,side:-1},
  park:{vista:{foot:70,peak:900,snow:560},shrub:.6,stone:.05,ground:[0x4c7030,0x5f8238],rock:0x7c7458,hill:6,tree:'broad',density:1.7,fog:.0006,backdrop:240,side:-1},
  alps:{water:1,view:1,vista:{foot:260,peak:1500,snow:520},shrub:.35,stone:1.3,bank:9,ground:[0x62793f,0x7c8850],rock:0x7a766e,hill:80,tree:'cedar',density:.6,fog:.0005,backdrop:700,snow:1,falls:2,side:-1},
  cape:{shrub:.4,stone:.2,ground:[0x7a8c42,0x93954e],rock:0x9a8a62,hill:12,tree:'broad',density:.14,fog:.00055,backdrop:0,water:1,side:1},
  real:{vista:{foot:60,peak:300},shrub:.5,stone:.5,ground:[0x56702f,0x74803e],rock:0x857a62,hill:0,tree:'broad',mixTree:'spread',density:1,fog:.00055,backdrop:0,side:1}
}
