"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight, BarChart3, CalendarDays, Check, ChevronRight, CirclePlay, Clock3,
  Download, Instagram, Layers3, Linkedin, Menu, Play, Plus, Send, Sparkles,
  Upload, WandSparkles, X, Youtube, Zap
} from "lucide-react";

const clips = [
  { title: "The uncomfortable truth about growth", time: "00:42", score: 96, color: "violet" },
  { title: "Why consistency beats talent", time: "00:31", score: 93, color: "blue" },
  { title: "Stop optimizing the wrong thing", time: "00:47", score: 89, color: "orange" },
];

const platforms = [
  { icon: Instagram, name: "Instagram", type: "Reel + caption", color: "#f45ac6" },
  { icon: Youtube, name: "YouTube", type: "Short + title", color: "#ff5b63" },
  { icon: Linkedin, name: "LinkedIn", type: "Video + post", color: "#5c9cff" },
  { icon: X, name: "X / Twitter", type: "Clip + thread", color: "#f5f5f5" },
];

const features = [
  { icon: Sparkles, n: "01", title: "Find moments worth sharing", text: "AI watches the whole conversation, then scores hooks, insights, stories, and emotional peaks." },
  { icon: Layers3, n: "02", title: "Make every format feel native", text: "Smart reframing follows faces, speakers, slides, and screen shares. No lazy center crops." },
  { icon: WandSparkles, n: "03", title: "Write the campaign around it", text: "Get platform-native posts, titles, hashtags, thumbnails, newsletters, and more." },
  { icon: CalendarDays, n: "04", title: "Publish while momentum is hot", text: "Review once, then schedule a complete month of content across every channel." },
];

function Logo() {
  return <a className="logo" href="/"><span><Play size={13} fill="currentColor" /></span>MyPost<span>AI</span></a>;
}

function StudioPreview() {
  const [active, setActive] = useState(0);
  return (
    <motion.div className="studio" initial={{ opacity: 0, y: 35 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .25, duration: .8 }}>
      <div className="studio-top">
        <div className="traffic"><i/><i/><i/></div>
        <div className="project-name"><span>Project</span><ChevronRight size={13}/> The Founder Podcast — Episode 42</div>
        <button><Send size={14}/> Export campaign</button>
      </div>
      <div className="studio-body">
        <aside className="studio-nav">
          <Logo />
          {["Overview", "Viral clips", "Social posts", "Thumbnails", "Calendar"].map((x, i) => <div className={i === 1 ? "active" : ""} key={x}><span>{i + 1}</span>{x}</div>)}
          <div className="side-progress"><b>Campaign ready</b><strong>24/30</strong><p><i /></p><small>6 assets left to review</small></div>
        </aside>
        <div className="clip-list">
          <div className="list-head"><span>AI viral clips</span><b>8 found</b></div>
          {clips.map((clip, i) => (
            <button key={clip.title} onClick={() => setActive(i)} className={active === i ? "selected" : ""}>
              <div className={`mini-video ${clip.color}`}><Play size={11} fill="white"/><small>{clip.time}</small></div>
              <span><b>{clip.title}</b><small><i/> {clip.score}% viral score</small></span>
            </button>
          ))}
          <div className="more-clips">+ 5 more moments found</div>
        </div>
        <div className="editor">
          <div className="editor-head"><span>Preview</span><div><button>9:16</button><button><Download size={13}/></button></div></div>
          <div className={`phone-video ${clips[active].color}`}>
            <div className="speaker"><div className="head"/><div className="body"/></div>
            <div className="caption">THE <em>BEST GROWTH</em><br/>STRATEGY IS OFTEN<br/>THE MOST OBVIOUS.</div>
            <div className="play-center"><Play fill="white" size={20}/></div>
            <div className="timeline"><i/></div>
          </div>
          <div className="score"><span><Sparkles size={15}/> AI engagement score</span><b>{clips[active].score}<small>/100</small></b></div>
        </div>
        <div className="output">
          <div className="output-head"><span>Ready to post</span><b><Check size={12}/> Generated</b></div>
          {platforms.map(({icon: Icon, name, type, color}) => <div className="platform" key={name}><i style={{color}}><Icon size={15}/></i><span><b>{name}</b><small>{type}</small></span><Check size={13}/></div>)}
          <button className="review"><Sparkles size={14}/> Review all 24 assets</button>
        </div>
      </div>
    </motion.div>
  );
}

export default function Home() {
  const [menu, setMenu] = useState(false);
  return (
    <main>
      <div className="ambient a1"/><div className="ambient a2"/>
      <nav><Logo/><div className={`navlinks ${menu ? "open" : ""}`}><a href="#workflow">How it works</a><a href="#features">Features</a><a href="#pricing">Pricing</a><a href="#faq">Resources</a></div><div className="nav-actions"><button className="login">Log in</button><a className="primary small" href="/studio">Start creating <ArrowRight size={14}/></a></div><button className="menu" onClick={() => setMenu(!menu)}>{menu ? <X/> : <Menu/>}</button></nav>

      <section className="hero">
        <motion.div className="eyebrow" initial={{opacity:0,y:8}} animate={{opacity:1,y:0}}><span><Sparkles size={13}/> New</span> Turn podcasts into 30-day campaigns <ChevronRight size={13}/></motion.div>
        <motion.h1 initial={{opacity:0,y:15}} animate={{opacity:1,y:0}} transition={{delay:.08}}>One video.<br/><em>Everywhere.</em></motion.h1>
        <motion.p initial={{opacity:0,y:15}} animate={{opacity:1,y:0}} transition={{delay:.15}}>Find the moments people remember. Turn them into clips, posts, and a full month of content, ready before your coffee gets cold.</motion.p>
        <motion.div className="hero-actions" initial={{opacity:0,y:15}} animate={{opacity:1,y:0}} transition={{delay:.2}}><a className="primary" href="/studio"><Upload size={17}/> Analyze your first video <ArrowRight size={16}/></a><a className="secondary" href="#workflow"><CirclePlay size={17}/> See how it works</a></motion.div>
        <div className="trust"><span><Check/> Free to use</span><span><Check/> No credit card</span><span><Check/> Platform-ready downloads</span></div>
        <StudioPreview/>
        <div className="proof"><span>POWERING CONTENT FOR</span>{["CREATORS", "FOUNDERS", "PODCASTERS", "AGENCIES", "MARKETERS"].map(x=><b key={x}>{x}</b>)}</div>
      </section>

      <section className="stats">
        <div><strong>10×</strong><span>more content<br/>from every upload</span></div>
        <div><strong>20<small>hrs</small></strong><span>saved every<br/>single week</span></div>
        <div><strong>300<small>%</small></strong><span>average engagement<br/>increase</span></div>
        <div><strong>5<small>min</small></strong><span>from raw video<br/>to full campaign</span></div>
      </section>

      <section id="features" className="section">
        <div className="section-tag"><Sparkles size={13}/> FROM RECORDING TO EVERYWHERE</div>
        <h2>Your content team,<br/><em>without the calendar chaos.</em></h2>
        <p className="lede">MyPostAI does the repetitive work around your ideas, so you can spend your time having better ones.</p>
        <div className="feature-grid">{features.map(({icon:Icon,n,title,text})=><article key={n}><div className="feature-icon"><Icon size={22}/><span>{n}</span></div><h3>{title}</h3><p>{text}</p><a>Explore feature <ArrowRight size={14}/></a></article>)}</div>
      </section>

      <section id="workflow" className="section workflow">
        <div className="workflow-copy"><div className="section-tag"><Zap size={13}/> ONE SIMPLE WORKFLOW</div><h2>Upload once.<br/><em>Show up all month.</em></h2><p>Drop in a YouTube link, podcast, webinar, or recording. MyPostAI handles everything between your raw idea and a finished campaign.</p><div className="steps">{["Upload your long-form video","AI finds and builds your best assets","Review, schedule, and publish"].map((s,i)=><div key={s}><b>{i+1}</b><span><strong>{s}</strong><small>{["MP4, MOV, MKV or YouTube URL","Clips, posts, thumbnails, and more","Every major social platform"][i]}</small></span></div>)}</div></div>
        <div className="process-card"><div className="process-top"><span>Processing campaign</span><b>87%</b></div><div className="process-bar"><i/></div><div className="upload-file"><div><CirclePlay size={25}/></div><span><b>Founder_Podcast_Ep42.mp4</b><small>48:22 · 1.8 GB</small></span><Check size={16}/></div>{["Transcript complete","8 viral moments detected","Creating platform versions","Writing social posts","Building content calendar"].map((x,i)=><div className={`process-row ${i<2?"done":i===2?"doing":""}`} key={x}><span>{i<2?<Check size={13}/>:i===2?<Sparkles size={13}/>:<Clock3 size={13}/>}</span><b>{x}</b><small>{i<2?"Done":i===2?"In progress":"Up next"}</small></div>)}</div>
      </section>

      <section id="pricing" className="section pricing">
        <div className="section-tag"><Sparkles size={13}/> FREE ACCESS</div><h2>Create clips for free.<br/><em>No payment wall.</em></h2>
        <div className="price-grid">
          {[["Free","£0","For creators, founders, and teams repurposing content",["YouTube URL processing","AI-detected clips","Platform-specific MP4 downloads"],"Start free"],["Creator Tools","£0","Everything needed to create social-ready clips today",["9:16, 4:5, 1:1, and 16:9 exports","Transcript-based moment detection","Project ZIP downloads"],"Open studio"],["Always Free","£0","No payment details required to process clips",["Fast adaptive processing","Manual clip timing edits","Download individual assets"],"Try now"]].map((p,i)=><article className={i===0?"popular":""} key={p[0] as string}>{i===0&&<span className="popular-label">FREE</span>}<h3>{p[0]}</h3><p>{p[2]}</p><div className="cost"><b>{p[1]}</b><span>/ now</span></div><a className={i===0?"primary":"secondary"} href="/studio">{p[4]} <ArrowRight size={14}/></a><ul>{(p[3] as string[]).map(x=><li key={x}><Check size={14}/>{x}</li>)}</ul></article>)}
        </div>
      </section>

      <section className="cta"><div className="ambient c1"/><div className="section-tag"><Sparkles size={13}/> YOUR NEXT MONTH OF CONTENT</div><h2>It starts with<br/><em>one upload.</em></h2><p>Turn your next recording into a complete, ready-to-download clip set for free.</p><a className="primary" href="/studio"><Plus size={16}/> Create free clips <ArrowRight size={16}/></a><small>No credit card required · Free access is enabled</small></section>
      <footer><Logo/><p>One video. A month of content. Everywhere.</p><div><a>Product</a><a>Pricing</a><a>Privacy</a><a>Terms</a></div><span>© 2026 MyPostAI</span></footer>
    </main>
  );
}
