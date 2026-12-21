import { useState, useEffect, useMemo } from "react";
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";

// ─── Configuration ────────────────────────────────────────────────────────────
// Set DEMO_MODE = false and fill in GITHUB_RAW_BASE when deploying for real.
const DEMO_MODE = true;
const GITHUB_RAW_BASE = "https://raw.githubusercontent.com/YOUR_USER/YOUR_REPO/main/data";

// ─── Seed Data (demo only) ────────────────────────────────────────────────────
const SEED_PROFILES = {
  profiles: [
    {
      id: "alex",
      name: "Alex",
      playlists: [
        { id: "alex_main",    name: "Main Vibes" },
        { id: "alex_workout", name: "Workout"    },
      ],
    },
    {
      id: "jordan",
      name: "Jordan",
      playlists: [
        { id: "jordan_chill", name: "Late Night" },
        { id: "jordan_road",  name: "Road Trip"  },
      ],
    },
    {
      id: "sam",
      name: "Sam",
      playlists: [
        { id: "sam_indie", name: "Indie Mix" },
      ],
    },
  ],
};

const SEED_SNAPSHOTS = [
  // ── Alex · Main Vibes ───────────────────────────────────────────────────────
  { id:"a1", profile_id:"alex", playlist_id:"alex_main", date:"2025-01-15",
    tracks:[
      {id:"t1",  title:"Midnight Rain",    artist:"Taylor Swift"  },
      {id:"t2",  title:"Blinding Lights",  artist:"The Weeknd"    },
      {id:"t3",  title:"As It Was",        artist:"Harry Styles"  },
      {id:"t4",  title:"Stay",             artist:"The Kid LAROI" },
      {id:"t5",  title:"Easy On Me",       artist:"Adele"         },
      {id:"t6",  title:"Heat Waves",       artist:"Glass Animals" },
    ]},
  { id:"a2", profile_id:"alex", playlist_id:"alex_main", date:"2025-02-20",
    tracks:[
      {id:"t1",  title:"Midnight Rain",    artist:"Taylor Swift"  },
      {id:"t3",  title:"As It Was",        artist:"Harry Styles"  },
      {id:"t6",  title:"Heat Waves",       artist:"Glass Animals" },
      {id:"t7",  title:"Flowers",          artist:"Miley Cyrus"   },
      {id:"t8",  title:"Kill Bill",        artist:"SZA"           },
      {id:"t9",  title:"Anti-Hero",        artist:"Taylor Swift"  },
    ]},
  { id:"a3", profile_id:"alex", playlist_id:"alex_main", date:"2025-03-30",
    tracks:[
      {id:"t6",  title:"Heat Waves",       artist:"Glass Animals" },
      {id:"t8",  title:"Kill Bill",        artist:"SZA"           },
      {id:"t9",  title:"Anti-Hero",        artist:"Taylor Swift"  },
      {id:"t11", title:"Escapism",         artist:"RAYE"          },
      {id:"t12", title:"Calm Down",        artist:"Rema"          },
      {id:"t13", title:"Creepin'",         artist:"Metro Boomin"  },
      {id:"t14", title:"Golden Hour",      artist:"JVKE"          },
    ]},
  { id:"a4", profile_id:"alex", playlist_id:"alex_main", date:"2025-05-01",
    tracks:[
      {id:"t8",  title:"Kill Bill",        artist:"SZA"           },
      {id:"t12", title:"Calm Down",        artist:"Rema"          },
      {id:"t15", title:"Boy's a Liar",     artist:"PinkPantheress"},
      {id:"t17", title:"Ella Baila Sola",  artist:"Eslabon Armado"},
      {id:"t19", title:"Tití Me Preguntó", artist:"Bad Bunny"     },
      {id:"t20", title:"Unholy",           artist:"Sam Smith"     },
      {id:"t21", title:"Lift Me Up",       artist:"Rihanna"       },
    ]},

  // ── Alex · Workout ──────────────────────────────────────────────────────────
  { id:"aw1", profile_id:"alex", playlist_id:"alex_workout", date:"2025-01-15",
    tracks:[
      {id:"wt1", title:"POWER",            artist:"Kanye West"    },
      {id:"wt2", title:"Lose Yourself",    artist:"Eminem"        },
      {id:"wt3", title:"Stronger",         artist:"Kanye West"    },
      {id:"wt4", title:"Till I Collapse",  artist:"Eminem"        },
      {id:"wt5", title:"Eye of the Tiger", artist:"Survivor"      },
    ]},
  { id:"aw2", profile_id:"alex", playlist_id:"alex_workout", date:"2025-03-01",
    tracks:[
      {id:"wt1", title:"POWER",            artist:"Kanye West"    },
      {id:"wt3", title:"Stronger",         artist:"Kanye West"    },
      {id:"wt5", title:"Eye of the Tiger", artist:"Survivor"      },
      {id:"wt6", title:"Headstrong",       artist:"Trapt"         },
      {id:"wt7", title:"Thunderstruck",    artist:"AC/DC"         },
      {id:"wt8", title:"Run the World",    artist:"Beyoncé"       },
    ]},
  { id:"aw3", profile_id:"alex", playlist_id:"alex_workout", date:"2025-05-01",
    tracks:[
      {id:"wt3", title:"Stronger",         artist:"Kanye West"    },
      {id:"wt7", title:"Thunderstruck",    artist:"AC/DC"         },
      {id:"wt8", title:"Run the World",    artist:"Beyoncé"       },
      {id:"wt9", title:"Can't Hold Us",    artist:"Macklemore"    },
      {id:"wt10",title:"Sicko Mode",       artist:"Travis Scott"  },
    ]},

  // ── Jordan · Late Night ─────────────────────────────────────────────────────
  { id:"j1", profile_id:"jordan", playlist_id:"jordan_chill", date:"2024-11-01",
    tracks:[
      {id:"jc1", title:"Nights",           artist:"Frank Ocean"   },
      {id:"jc2", title:"Ivy",              artist:"Frank Ocean"   },
      {id:"jc3", title:"Self Control",     artist:"Frank Ocean"   },
      {id:"jc4", title:"Nikes",            artist:"Frank Ocean"   },
      {id:"jc5", title:"Pink + White",     artist:"Frank Ocean"   },
    ]},
  { id:"j2", profile_id:"jordan", playlist_id:"jordan_chill", date:"2025-01-10",
    tracks:[
      {id:"jc1", title:"Nights",           artist:"Frank Ocean"   },
      {id:"jc3", title:"Self Control",     artist:"Frank Ocean"   },
      {id:"jc6", title:"Pyramids",         artist:"Frank Ocean"   },
      {id:"jc7", title:"Redbone",          artist:"Childish Gambino"},
      {id:"jc8", title:"Me and Your Mama", artist:"Childish Gambino"},
      {id:"jc9", title:"Terrified",        artist:"Childish Gambino"},
    ]},
  { id:"j3", profile_id:"jordan", playlist_id:"jordan_chill", date:"2025-03-15",
    tracks:[
      {id:"jc1", title:"Nights",           artist:"Frank Ocean"   },
      {id:"jc7", title:"Redbone",          artist:"Childish Gambino"},
      {id:"jc10",title:"Slow Burn",        artist:"Kacey Musgraves"},
      {id:"jc11",title:"Happy & Sad",      artist:"Kacey Musgraves"},
      {id:"jc12",title:"Butterflies",      artist:"Kacey Musgraves"},
      {id:"jc13",title:"Wonder",           artist:"Shawn Mendes"  },
      {id:"jc14",title:"Fallingforyou",    artist:"The 1975"      },
    ]},
  { id:"j4", profile_id:"jordan", playlist_id:"jordan_chill", date:"2025-05-01",
    tracks:[
      {id:"jc1", title:"Nights",           artist:"Frank Ocean"   },
      {id:"jc10",title:"Slow Burn",        artist:"Kacey Musgraves"},
      {id:"jc14",title:"Fallingforyou",    artist:"The 1975"      },
      {id:"jc15",title:"The Ballad of Me and My Brain", artist:"The 1975"},
      {id:"jc16",title:"If You're Too Shy",artist:"The 1975"      },
      {id:"jc17",title:"somebody else",    artist:"The 1975"      },
      {id:"jc18",title:"robbers",          artist:"The 1975"      },
    ]},

  // ── Jordan · Road Trip ──────────────────────────────────────────────────────
  { id:"jr1", profile_id:"jordan", playlist_id:"jordan_road", date:"2024-12-01",
    tracks:[
      {id:"rt1", title:"Take It Easy",     artist:"Eagles"        },
      {id:"rt2", title:"Life is a Highway",artist:"Tom Cochrane"  },
      {id:"rt3", title:"Born to Run",      artist:"Bruce Springsteen"},
      {id:"rt4", title:"Go Your Own Way",  artist:"Fleetwood Mac" },
      {id:"rt5", title:"Ramblin' Man",     artist:"Allman Brothers"},
    ]},
  { id:"jr2", profile_id:"jordan", playlist_id:"jordan_road", date:"2025-04-10",
    tracks:[
      {id:"rt1", title:"Take It Easy",     artist:"Eagles"        },
      {id:"rt3", title:"Born to Run",      artist:"Bruce Springsteen"},
      {id:"rt4", title:"Go Your Own Way",  artist:"Fleetwood Mac" },
      {id:"rt6", title:"Fast Car",         artist:"Tracy Chapman" },
      {id:"rt7", title:"Africa",           artist:"Toto"          },
      {id:"rt8", title:"Don't Stop Me Now",artist:"Queen"         },
      {id:"rt9", title:"Mr. Brightside",   artist:"The Killers"   },
    ]},

  // ── Sam · Indie Mix ─────────────────────────────────────────────────────────
  { id:"sm1", profile_id:"sam", playlist_id:"sam_indie", date:"2025-01-05",
    tracks:[
      {id:"si1", title:"Motion Sickness",  artist:"Phoebe Bridgers"},
      {id:"si2", title:"Funeral",          artist:"Phoebe Bridgers"},
      {id:"si3", title:"Garden Song",      artist:"Phoebe Bridgers"},
      {id:"si4", title:"Savior Complex",   artist:"Phoebe Bridgers"},
      {id:"si5", title:"Kyoto",            artist:"Phoebe Bridgers"},
    ]},
  { id:"sm2", profile_id:"sam", playlist_id:"sam_indie", date:"2025-02-14",
    tracks:[
      {id:"si1", title:"Motion Sickness",  artist:"Phoebe Bridgers"},
      {id:"si3", title:"Garden Song",      artist:"Phoebe Bridgers"},
      {id:"si6", title:"Moon Song",        artist:"Phoebe Bridgers"},
      {id:"si7", title:"Atlanta",          artist:"Indigo De Souza"},
      {id:"si8", title:"Kill Me",          artist:"Indigo De Souza"},
      {id:"si9", title:"Real Pain",        artist:"Indigo De Souza"},
    ]},
  { id:"sm3", profile_id:"sam", playlist_id:"sam_indie", date:"2025-04-01",
    tracks:[
      {id:"si1", title:"Motion Sickness",  artist:"Phoebe Bridgers"},
      {id:"si6", title:"Moon Song",        artist:"Phoebe Bridgers"},
      {id:"si9", title:"Real Pain",        artist:"Indigo De Souza"},
      {id:"si10",title:"White Flag",       artist:"Joseph"         },
      {id:"si11",title:"Canyon",           artist:"Joseph"         },
      {id:"si12",title:"Fighter",          artist:"Joseph"         },
      {id:"si13",title:"Older",            artist:"Lizzy McAlpine" },
      {id:"si14",title:"ceilings",         artist:"Lizzy McAlpine" },
    ]},
  { id:"sm4", profile_id:"sam", playlist_id:"sam_indie", date:"2025-05-05",
    tracks:[
      {id:"si1", title:"Motion Sickness",  artist:"Phoebe Bridgers"},
      {id:"si6", title:"Moon Song",        artist:"Phoebe Bridgers"},
      {id:"si13",title:"Older",            artist:"Lizzy McAlpine" },
      {id:"si14",title:"ceilings",         artist:"Lizzy McAlpine" },
      {id:"si15",title:"five seconds flat",artist:"Lizzy McAlpine" },
      {id:"si16",title:"To the Dogs",      artist:"hand habits"    },
      {id:"si17",title:"placeholder",      artist:"hand habits"    },
      {id:"si18",title:"All the Way",      artist:"Waxahatchee"    },
    ]},
];

// ─── Data Loading ─────────────────────────────────────────────────────────────
async function loadData() {
  if (DEMO_MODE) return { profiles: SEED_PROFILES, snapshots: SEED_SNAPSHOTS };
  const profilesUrl = `${GITHUB_RAW_BASE}/profiles.json`;
  const snapshotsUrl = `${GITHUB_RAW_BASE}/snapshots.jsonl`;
  const [pRes, sRes] = await Promise.all([fetch(profilesUrl), fetch(snapshotsUrl)]);
  if (!pRes.ok) throw new Error(`Failed to load ${profilesUrl} (HTTP ${pRes.status})`);
  if (!sRes.ok) throw new Error(`Failed to load ${snapshotsUrl} (HTTP ${sRes.status})`);
  const profiles = await pRes.json();
  if (!profiles || !Array.isArray(profiles.profiles)) {
    throw new Error(`Invalid profiles file at ${profilesUrl}: expected a 'profiles' array`);
  }
  const jsonlText = await sRes.text();
  let snapshots;
  try {
    snapshots = jsonlText.trim().split("\n").filter(Boolean).map(JSON.parse);
  } catch (err) {
    throw new Error(`Invalid JSONL in ${snapshotsUrl}: ${err.message}`);
  }
  return { profiles, snapshots };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function diff(prev, curr) {
  const pIds = new Set(prev.tracks.map((t) => t.id));
  const cIds = new Set(curr.tracks.map((t) => t.id));
  return {
    added:   curr.tracks.filter((t) => !pIds.has(t.id)),
    removed: prev.tracks.filter((t) => !cIds.has(t.id)),
    kept:    curr.tracks.filter((t) =>  pIds.has(t.id)),
  };
}

function buildTimeline(snaps) {
  return snaps.map((s, i) => {
    if (i === 0) return { date: s.date, added: s.tracks.length, removed: 0, total: s.tracks.length };
    const d = diff(snaps[i - 1], s);
    return { date: s.date, added: d.added.length, removed: d.removed.length, total: s.tracks.length };
  });
}

function buildLongevity(snaps) {
  if (snaps.length < 2) return [];
  const last = snaps[snaps.length - 1].tracks;
  return last.map((t) => {
    let streak = 0;
    for (let i = snaps.length - 1; i >= 0; i--) {
      if (snaps[i].tracks.find((x) => x.id === t.id)) streak++;
      else break;
    }
    return { ...t, streak };
  }).sort((a, b) => b.streak - a.streak).slice(0, 8);
}

const COLORS = ["#1DB954","#FF6B6B","#4ECDC4","#FFE66D","#A8DADC","#F4A261","#C77DFF","#E76F51"];

// ─── Small Components ─────────────────────────────────────────────────────────
function TrackBadge({ track, type }) {
  const C = {
    added:   { bg:"rgba(29,185,84,0.12)",   bd:"rgba(29,185,84,0.3)",   ic:"+", cl:"#1DB954" },
    removed: { bg:"rgba(255,107,107,0.09)", bd:"rgba(255,107,107,0.28)",ic:"−", cl:"#FF6B6B" },
    kept:    { bg:"rgba(255,255,255,0.02)", bd:"rgba(255,255,255,0.06)",ic:"·", cl:"#383838" },
  }[type];
  return (
    <div style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 10px", borderRadius:8, background:C.bg, border:`1px solid ${C.bd}`, marginBottom:4 }}>
      <span style={{ fontFamily:"monospace", color:C.cl, fontSize:14, fontWeight:700, width:14, textAlign:"center" }}>{C.ic}</span>
      <div style={{ minWidth:0 }}>
        <div style={{ fontSize:12, color: type==="kept"?"#555":"#ddd", fontWeight:500, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{track.title}</div>
        <div style={{ fontSize:10, color:"#404040" }}>{track.artist}</div>
      </div>
    </div>
  );
}

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"#0c0c0c", border:"1px solid #1e1e1e", borderRadius:8, padding:"10px 14px", fontSize:12 }}>
      <div style={{ color:"#444", marginBottom:6, fontSize:10, letterSpacing:"0.1em", textTransform:"uppercase" }}>{label}</div>
      {payload.map((p) => <div key={p.name} style={{ color:p.color, marginBottom:2 }}>{p.name}: <strong>{p.value}</strong></div>)}
    </div>
  );
};

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState(null);
  const [profiles, setProfiles]         = useState(null);
  const [allSnaps, setAllSnaps]         = useState([]);
  const [activeProfileId, setActiveProfileId] = useState(null);
  const [activePlaylistId, setActivePlaylistId] = useState(null);
  const [selectedIdx, setSelectedIdx]   = useState(0);
  const [view, setView]                 = useState("overview");
  const [profileOpen, setProfileOpen]   = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadData()
      .then(({ profiles, snapshots }) => {
        if (cancelled) return;
        setProfiles(profiles);
        setAllSnaps(snapshots);
        const p0 = profiles.profiles[0];
        setActiveProfileId(p0?.id || null);
        setActivePlaylistId(p0?.playlists?.[0]?.id || null);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.message || String(err));
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  // Reset when playlist changes
  useEffect(() => { setSelectedIdx(0); setView("overview"); }, [activePlaylistId]);

  const activeProfile = profiles?.profiles.find((p) => p.id === activeProfileId);
  const playlists     = activeProfile?.playlists || [];

  const playlistSnaps = useMemo(
    () => allSnaps
      .filter((s) => s.profile_id === activeProfileId && s.playlist_id === activePlaylistId)
      .sort((a, b) => a.date.localeCompare(b.date)),
    [allSnaps, activeProfileId, activePlaylistId]
  );

  const timeline    = useMemo(() => buildTimeline(playlistSnaps), [playlistSnaps]);
  const longevity   = useMemo(() => buildLongevity(playlistSnaps), [playlistSnaps]);
  const si          = Math.min(selectedIdx, Math.max(0, playlistSnaps.length - 1));
  const selSnap     = playlistSnaps[si];
  const prevSnap    = playlistSnaps[si - 1];
  const snapDiff    = selSnap && prevSnap ? diff(prevSnap, selSnap) : { added: selSnap?.tracks || [], removed: [], kept: [] };

  const navItems = ["overview","changes","longevity"];

  if (loading) return (
    <div style={{ minHeight:"100vh", background:"#080808", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ color:"#2a2a2a", fontSize:12, letterSpacing:"0.15em" }}>LOADING</div>
    </div>
  );

  if (error) return (
    <div style={{ minHeight:"100vh", background:"#080808", color:"#eee", display:"flex", alignItems:"center", justifyContent:"center", padding:24, fontFamily:"'DM Sans',sans-serif" }}>
      <div style={{ maxWidth:560 }}>
        <div style={{ fontSize:15, fontFamily:"'DM Serif Display',serif", marginBottom:8 }}>Sonoflux</div>
        <div style={{ color:"#FF6B6B", fontSize:13, marginBottom:8 }}>Could not load data</div>
        <div style={{ color:"#888", fontSize:12, marginBottom:12, wordBreak:"break-word" }}>{error}</div>
        <div style={{ color:"#444", fontSize:11, lineHeight:1.6 }}>
          Check DEMO_MODE is false and GITHUB_RAW_BASE ({GITHUB_RAW_BASE}) points to your repo's data directory.
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight:"100vh", background:"#080808", color:"#eee", fontFamily:"'DM Sans',sans-serif" }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,400&family=DM+Serif+Display&display=swap" rel="stylesheet" />
      <style>{`
        *{box-sizing:border-box;}
        ::-webkit-scrollbar{width:3px;} ::-webkit-scrollbar-track{background:#0a0a0a;} ::-webkit-scrollbar-thumb{background:#1e1e1e;border-radius:2px;}
        button{transition:all 0.15s;} button:active{transform:scale(0.97);}
        .snap-row:hover{border-color:#242424!important;}
        .pl-tab:hover{color:#aaa!important;}
        .profile-item:hover{background:#151515!important;}
      `}</style>

      {/* ── Header ── */}
      <div style={{ padding:"16px 24px", display:"flex", alignItems:"center", justifyContent:"space-between", borderBottom:"1px solid #111" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:30, height:30, borderRadius:"50%", background:"#1DB954", display:"flex", alignItems:"center", justifyContent:"center", fontSize:15 }}>♪</div>
          <div>
            <span style={{ fontSize:15, fontFamily:"'DM Serif Display',serif" }}>Sonoflux</span>
            <span style={{ fontSize:9, color:"#2e2e2e", marginLeft:10, letterSpacing:"0.12em" }}>TASTE EVOLUTION TRACKER</span>
          </div>
        </div>

        {/* Profile dropdown */}
        <div style={{ position:"relative" }}>
          <button onClick={() => setProfileOpen((v) => !v)} style={{
            background:"#111", border:"1px solid #1e1e1e", borderRadius:8,
            padding:"7px 14px", color:"#888", cursor:"pointer", fontSize:13,
            display:"flex", alignItems:"center", gap:8,
          }}>
            <span style={{ width:7, height:7, borderRadius:"50%", background:"#1DB954", display:"inline-block" }} />
            {activeProfile?.name || "—"}
            <span style={{ color:"#333", fontSize:9 }}>▾</span>
          </button>

          {profileOpen && (
            <div style={{ position:"absolute", right:0, top:"calc(100% + 6px)", background:"#0e0e0e", border:"1px solid #1e1e1e", borderRadius:10, padding:5, minWidth:170, zIndex:60, boxShadow:"0 8px 24px rgba(0,0,0,0.5)" }}>
              {profiles.profiles.map((p) => (
                <button key={p.id} className="profile-item" onClick={() => {
                  setActiveProfileId(p.id);
                  setActivePlaylistId(p.playlists[0]?.id || null);
                  setProfileOpen(false);
                }} style={{
                  display:"block", width:"100%", textAlign:"left",
                  background: p.id === activeProfileId ? "#181818" : "transparent",
                  border:"none", borderRadius:7, padding:"8px 12px",
                  color: p.id === activeProfileId ? "#eee" : "#555",
                  cursor:"pointer", fontSize:13,
                }}>
                  {p.id === activeProfileId && <span style={{ color:"#1DB954", marginRight:6 }}>✓</span>}
                  {p.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Playlist tabs ── */}
      <div style={{ padding:"12px 24px", borderBottom:"1px solid #0e0e0e", display:"flex", alignItems:"center", gap:14 }}>
        <span style={{ fontSize:9, color:"#2a2a2a", letterSpacing:"0.12em", textTransform:"uppercase", whiteSpace:"nowrap" }}>Playlist</span>
        <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
          {playlists.map((pl) => {
            const active = pl.id === activePlaylistId;
            return (
              <button key={pl.id} className="pl-tab" onClick={() => setActivePlaylistId(pl.id)} style={{
                background: active ? "#161616" : "transparent",
                border: `1px solid ${active ? "#282828" : "#141414"}`,
                borderRadius:7, padding:"5px 13px",
                color: active ? "#ccc" : "#383838",
                cursor:"pointer", fontSize:12,
                fontWeight: active ? 500 : 400,
              }}>
                {pl.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Body ── */}
      <div style={{ display:"grid", gridTemplateColumns:"190px 1fr", minHeight:"calc(100vh - 109px)" }}>

        {/* Snapshot rail */}
        <div style={{ borderRight:"1px solid #0e0e0e", padding:"18px 12px", overflow:"auto" }}>
          <div style={{ fontSize:9, color:"#282828", letterSpacing:"0.14em", textTransform:"uppercase", marginBottom:10, paddingLeft:4 }}>Snapshots</div>
          {playlistSnaps.length === 0 && <div style={{ color:"#252525", fontSize:12, paddingLeft:4, paddingTop:8 }}>None yet</div>}
          {playlistSnaps.map((snap, i) => {
            const tl = timeline[i];
            const active = i === si;
            return (
              <div key={snap.id} className="snap-row" onClick={() => setSelectedIdx(i)} style={{
                padding:"9px 11px", borderRadius:9,
                border:`1px solid ${active ? "#1DB954" : "#161616"}`,
                background: active ? "rgba(29,185,84,0.06)" : "transparent",
                marginBottom:5, cursor:"pointer",
              }}>
                <div style={{ fontSize:12, fontWeight:600, color: active ? "#ddd" : "#666", marginBottom:3 }}>{snap.date}</div>
                <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
                  {i > 0 && tl.added > 0   && <span style={{ fontSize:9, color:"#1DB954", background:"rgba(29,185,84,0.1)",  borderRadius:3, padding:"1px 5px" }}>+{tl.added}</span>}
                  {i > 0 && tl.removed > 0 && <span style={{ fontSize:9, color:"#FF6B6B", background:"rgba(255,107,107,0.09)",borderRadius:3, padding:"1px 5px" }}>−{tl.removed}</span>}
                  <span style={{ fontSize:9, color:"#2e2e2e", background:"#111", borderRadius:3, padding:"1px 5px" }}>{tl.total}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Main panel */}
        <div style={{ padding:"22px 26px", overflow:"auto" }}>

          {/* View nav */}
          <div style={{ display:"flex", gap:3, marginBottom:22, background:"#0c0c0c", border:"1px solid #161616", borderRadius:9, padding:3, width:"fit-content" }}>
            {navItems.map((n) => (
              <button key={n} onClick={() => setView(n)} style={{
                background: view===n ? "#181818" : "transparent",
                border: `1px solid ${view===n ? "#242424" : "transparent"}`,
                borderRadius:6, padding:"5px 15px",
                color: view===n ? "#ddd" : "#3a3a3a",
                cursor:"pointer", fontSize:12,
                fontWeight: view===n ? 500 : 400,
                textTransform:"capitalize",
              }}>{n}</button>
            ))}
          </div>

          {/* Empty state */}
          {playlistSnaps.length === 0 && (
            <div style={{ color:"#222", fontSize:13, paddingTop:32 }}>No snapshots for this playlist yet — run the fetch script to get started.</div>
          )}

          {/* ── Overview ── */}
          {selSnap && view === "overview" && (
            <div>
              <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:20 }}>
                {[
                  { label:"Total Tracks", value: selSnap.tracks.length, color:"#ccc"    },
                  { label:"Added",        value: snapDiff.added.length,  color:"#1DB954" },
                  { label:"Removed",      value: snapDiff.removed.length,color:"#FF6B6B" },
                ].map((s) => (
                  <div key={s.label} style={{ background:"#0c0c0c", border:"1px solid #161616", borderRadius:10, padding:"14px 18px" }}>
                    <div style={{ fontSize:9, color:"#303030", letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:6 }}>{s.label}</div>
                    <div style={{ fontSize:30, fontFamily:"'DM Serif Display',serif", color:s.color }}>{s.value}</div>
                  </div>
                ))}
              </div>
              <div style={{ background:"#0c0c0c", border:"1px solid #161616", borderRadius:10, padding:"18px 22px", marginBottom:14 }}>
                <div style={{ fontSize:9, color:"#303030", letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:14 }}>Additions & Removals</div>
                <ResponsiveContainer width="100%" height={170}>
                  <BarChart data={timeline} barGap={3}>
                    <CartesianGrid strokeDasharray="2 4" stroke="#131313" />
                    <XAxis dataKey="date" tick={{ fill:"#303030", fontSize:9 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill:"#303030", fontSize:9 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<Tip />} />
                    <Bar dataKey="added"   name="Added"   fill="#1DB954" radius={[3,3,0,0]} />
                    <Bar dataKey="removed" name="Removed" fill="#FF6B6B" radius={[3,3,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div style={{ background:"#0c0c0c", border:"1px solid #161616", borderRadius:10, padding:"18px 22px" }}>
                <div style={{ fontSize:9, color:"#303030", letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:14 }}>Playlist Size</div>
                <ResponsiveContainer width="100%" height={130}>
                  <LineChart data={timeline}>
                    <CartesianGrid strokeDasharray="2 4" stroke="#131313" />
                    <XAxis dataKey="date" tick={{ fill:"#303030", fontSize:9 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill:"#303030", fontSize:9 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<Tip />} />
                    <Line type="monotone" dataKey="total" name="Tracks" stroke="#aaa" strokeWidth={2} dot={{ fill:"#aaa", r:3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* ── Changes ── */}
          {selSnap && view === "changes" && (
            <div>
              <div style={{ marginBottom:18 }}>
                <div style={{ fontSize:15, fontFamily:"'DM Serif Display',serif", marginBottom:3 }}>{selSnap.date}</div>
                <div style={{ fontSize:11, color:"#383838" }}>
                  {prevSnap ? `Compared to ${prevSnap.date}` : "Initial snapshot — all tracks shown as added"}
                </div>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:14 }}>
                <div>
                  <div style={{ fontSize:9, color:"#1DB954", letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:8 }}>Added ({snapDiff.added.length})</div>
                  {snapDiff.added.length === 0
                    ? <div style={{ color:"#222", fontSize:12 }}>None</div>
                    : snapDiff.added.map((t) => <TrackBadge key={t.id} track={t} type="added" />)}
                </div>
                <div>
                  <div style={{ fontSize:9, color:"#FF6B6B", letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:8 }}>Removed ({snapDiff.removed.length})</div>
                  {snapDiff.removed.length === 0
                    ? <div style={{ color:"#222", fontSize:12 }}>None</div>
                    : snapDiff.removed.map((t) => <TrackBadge key={t.id} track={t} type="removed" />)}
                </div>
                <div>
                  <div style={{ fontSize:9, color:"#303030", letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:8 }}>Kept ({snapDiff.kept.length})</div>
                  {snapDiff.kept.map((t) => <TrackBadge key={t.id} track={t} type="kept" />)}
                </div>
              </div>
            </div>
          )}

          {/* ── Longevity ── */}
          {selSnap && view === "longevity" && (
            <div>
              <div style={{ background:"#0c0c0c", border:"1px solid #161616", borderRadius:10, padding:"18px 22px", marginBottom:14 }}>
                <div style={{ fontSize:9, color:"#303030", letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:18 }}>Longest Streaks (tracks still in playlist)</div>
                {longevity.length === 0
                  ? <div style={{ color:"#222", fontSize:12 }}>Need at least 2 snapshots to show streaks.</div>
                  : longevity.map((t, i) => {
                      const pct = (t.streak / longevity[0].streak) * 100;
                      return (
                        <div key={t.id} style={{ marginBottom:13 }}>
                          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:5 }}>
                            <div>
                              <span style={{ fontSize:12, color:"#ccc" }}>{t.title}</span>
                              <span style={{ fontSize:10, color:"#383838", marginLeft:8 }}>{t.artist}</span>
                            </div>
                            <span style={{ fontSize:11, color: i===0 ? "#1DB954" : "#444", fontVariantNumeric:"tabular-nums", whiteSpace:"nowrap", marginLeft:12 }}>
                              {t.streak} snap{t.streak!==1?"s":""}
                            </span>
                          </div>
                          <div style={{ height:3, background:"#141414", borderRadius:2 }}>
                            <div style={{ height:"100%", width:`${pct}%`, background: i===0?"#1DB954":"#242424", borderRadius:2 }} />
                          </div>
                        </div>
                      );
                    })}
              </div>

              <div style={{ background:"#0c0c0c", border:"1px solid #161616", borderRadius:10, padding:"18px 22px" }}>
                <div style={{ fontSize:9, color:"#303030", letterSpacing:"0.1em", textTransform:"uppercase", marginBottom:14 }}>Turnover % Per Snapshot</div>
                <ResponsiveContainer width="100%" height={140}>
                  <LineChart data={timeline.map((d) => ({ ...d, turnover: d.total ? Math.round(((d.added + d.removed) / d.total) * 100) : 0 }))}>
                    <CartesianGrid strokeDasharray="2 4" stroke="#131313" />
                    <XAxis dataKey="date" tick={{ fill:"#303030", fontSize:9 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill:"#303030", fontSize:9 }} axisLine={false} tickLine={false} unit="%" domain={[0,100]} />
                    <Tooltip content={<Tip />} />
                    <Line type="monotone" dataKey="turnover" name="Turnover %" stroke="#FFE66D" strokeWidth={2} dot={{ fill:"#FFE66D", r:3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
