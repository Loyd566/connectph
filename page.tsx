"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bell, Bookmark, Compass, Heart, Home, ImagePlus, LogOut, MessageCircle,
  MoreHorizontal, Search, Send, Settings, ShieldCheck, Sparkles, UserRound,
  Users, X, Menu, Globe2
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Profile = { id: string; username: string; full_name: string; avatar_url?: string | null; bio?: string | null };
type Post = { id: string; user_id: string; content: string; image_url?: string | null; created_at: string; profiles?: Profile; likes?: { user_id: string }[]; comments?: { id: string; content: string; user_id: string }[] };

const demoPosts: Post[] = [
  { id: "demo-1", user_id: "sample-1", content: "Welcome to ConnectPH! 🎉 A new space to share your moments, meet people, and build your community. What would you like to share today?", created_at: new Date().toISOString(), profiles: { id: "sample-1", username: "connectph_team", full_name: "ConnectPH Community" }, likes: [{user_id:"a"},{user_id:"b"},{user_id:"c"}], comments: [] },
  { id: "demo-2", user_id: "sample-2", content: "Small moments make great memories. Here's to finding your people and making new connections. ✨", created_at: new Date(Date.now()-3600000).toISOString(), profiles: { id: "sample-2", username: "anna_s", full_name: "Anna Santos" }, likes: [{user_id:"a"},{user_id:"b"}], comments: [] }
];

export default function HomePage() {
  const [session, setSession] = useState<any>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<Post[]>(demoPosts);
  const [content, setContent] = useState("");
  const [active, setActive] = useState("Home");
  const [authMode, setAuthMode] = useState<"login"|"signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({data}) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session?.user) return;
    let alive = true;
    (async () => {
      const user = session.user;
      let { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
      if (!p) {
        const seed = { id: user.id, username: user.user_metadata?.username || user.email?.split("@")[0] || "member", full_name: user.user_metadata?.full_name || "New member" };
        const result = await supabase.from("profiles").upsert(seed).select().single();
        p = result.data;
      }
      if (alive) setProfile(p);
      const { data } = await supabase.from("posts").select("*, profiles(*), likes(user_id), comments(id,content,user_id)").order("created_at", { ascending: false }).limit(50);
      if (alive && data) setPosts(data as Post[]);
    })();
    return () => { alive = false; };
  }, [session]);

  const filteredPosts = useMemo(() => posts.filter(p => (p.content || "").toLowerCase().includes(search.toLowerCase()) || (p.profiles?.full_name || "").toLowerCase().includes(search.toLowerCase())), [posts, search]);
  const configured = !!supabase;

  async function authenticate(e: React.FormEvent) {
    e.preventDefault(); if (!supabase) return;
    setBusy(true); setNotice("");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName, username } } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) setNotice(result.error.message);
    else setNotice(authMode === "signup" ? "Account created. Check your email if confirmation is enabled." : "Welcome back!");
  }

  async function publish() {
    if (!content.trim() || !session?.user || !supabase) return;
    setBusy(true);
    const { data, error } = await supabase.from("posts").insert({ user_id: session.user.id, content: content.trim() }).select("*, profiles(*), likes(user_id), comments(id,content,user_id)").single();
    setBusy(false);
    if (error) setNotice(error.message);
    else { setPosts([data as Post, ...posts]); setContent(""); setNotice("Your post is live!"); }
  }

  async function toggleLike(post: Post) {
    if (!supabase || !session?.user) { setNotice("Sign in to like posts."); return; }
    const exists = post.likes?.some(l => l.user_id === session.user.id);
    const result = exists
      ? await supabase.from("likes").delete().eq("post_id", post.id).eq("user_id", session.user.id)
      : await supabase.from("likes").insert({ post_id: post.id, user_id: session.user.id });
    if (result.error) setNotice(result.error.message);
    else setPosts(posts.map(p => p.id === post.id ? {...p, likes: exists ? (p.likes||[]).filter(l=>l.user_id!==session.user.id) : [...(p.likes||[]), {user_id:session.user.id}]} : p));
  }

  async function signOut() { if (supabase) await supabase.auth.signOut(); setProfile(null); setActive("Home"); }

  const nav = [
    {name:"Home", icon:Home}, {name:"Explore", icon:Compass}, {name:"Friends", icon:Users},
    {name:"Messages", icon:MessageCircle}, {name:"Saved", icon:Bookmark}, {name:"Profile", icon:UserRound}
  ];

  return <main className="app-shell">
    <header className="topbar">
      <button className="mobile-toggle icon-btn" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Menu"><Menu size={21}/></button>
      <a className="brand" href="#"><span className="brand-mark"><Sparkles size={19}/></span><span>connect<span className="brand-accent">ph</span></span></a>
      <div className="searchbox"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search people, posts, communities..." /></div>
      <div className="top-actions"><button className="icon-btn" title="Notifications"><Bell size={19}/><i/></button><button className="avatar avatar-small">{profile?.full_name?.[0] || "C"}</button></div>
    </header>

    <div className="layout">
      <aside className={`sidebar ${mobileMenu?"sidebar-open":""}`}>
        <div className="side-profile"><div className="avatar avatar-large">{profile?.full_name?.[0] || "C"}</div><div><b>{profile?.full_name || "Welcome to ConnectPH"}</b><small>{profile ? "@"+profile.username : "Find your community"}</small></div></div>
        <div className="nav-label">MENU</div>
        {nav.map(item => {const Icon=item.icon;return <button key={item.name} className={`nav-item ${active===item.name?"selected":""}`} onClick={()=>{setActive(item.name);setMobileMenu(false);}}><Icon size={19}/><span>{item.name}</span>{item.name==="Messages"&&<em>2</em>}</button>})}
        <div className="sidebar-card"><div className="mini-orb"><Sparkles size={17}/></div><b>Your space, your people.</b><p>Make meaningful connections, one post at a time.</p><span>CONNECTPH COMMUNITY</span></div>
        <button className="nav-item muted-nav"><Settings size={19}/>Settings</button>
        {session && <button className="nav-item muted-nav" onClick={signOut}><LogOut size={19}/>Sign out</button>}
        <div className="side-foot">About · Guidelines · Privacy<br/>© 2026 ConnectPH</div>
      </aside>

      <section className="feed-column">
        <div className="welcome-row"><div><div className="eyebrow"><span className="live-dot"/> YOUR COMMUNITY, YOUR WAY</div><h1>{active==="Home"?"Your daily dose of connection":active}</h1><p>Discover what's happening in your circle.</p></div><div className="date-chip"><Globe2 size={15}/> Public community</div></div>

        {!configured && <div className="setup-banner"><ShieldCheck size={19}/><div><b>Preview mode</b><span>Connect your free Supabase project to activate real accounts, posts and likes. See SETUP.md in the project.</span></div></div>}

        {active==="Home" || active==="Explore" ? <>
          <div className="stories">
            <div className="story add-story"><div className="story-circle"><span>＋</span></div><b>Add story</b><small>Share a moment</small></div>
            {["Mika","Paolo","Jessa","Ken"].map((n,i)=><div className={`story story-${i}`} key={n}><div className="story-circle">{n[0]}</div><b>{n}</b><small>New story</small></div>)}
          </div>
          <div className="composer card">
            <div className="composer-top"><div className="avatar">{profile?.full_name?.[0]||"Y"}</div><button className="composer-prompt" onClick={()=>document.getElementById("post-input")?.focus()}>{profile?`What's on your mind, ${profile.full_name.split(" ")[0]}?`:"What's on your mind?"}</button></div>
            <textarea id="post-input" value={content} onChange={e=>setContent(e.target.value)} placeholder="Share a thought, a moment, or something inspiring..." rows={2}/>
            <div className="composer-bottom"><div className="composer-tools"><span><ImagePlus size={17}/> Photo</span><span><Sparkles size={17}/> Feeling</span></div><button className="primary-btn" onClick={publish} disabled={busy || !content.trim()}>Post <Send size={15}/></button></div>
            {!session && configured && <small className="hint">Sign in to publish to the community.</small>}
          </div>
          {notice && <div className="notice">{notice}<button onClick={()=>setNotice("")}><X size={14}/></button></div>}
          <div className="feed-heading"><div><h2>{active==="Explore"?"Explore posts":"Your feed"}</h2><span>Fresh updates from the community</span></div><button className="sort-btn">For you⌄</button></div>
          {filteredPosts.map(post=><article className="post-card card" key={post.id}>
            <div className="post-head"><div className="avatar">{post.profiles?.full_name?.[0]||"U"}</div><div className="post-author"><b>{post.profiles?.full_name||"ConnectPH member"} <span className="verified">✦</span></b><small>@{post.profiles?.username||"member"} · {new Date(post.created_at).toLocaleString()}</small></div><button className="icon-btn"><MoreHorizontal size={20}/></button></div>
            <p className="post-content">{post.content}</p>
            {post.image_url && <img className="post-image" src={post.image_url} alt="Post attachment"/>}
            <div className="post-stats"><span>💙 {post.likes?.length||0} likes</span><span>{post.comments?.length||0} comments</span></div>
            <div className="post-actions"><button onClick={()=>toggleLike(post)}><Heart size={18}/> Like</button><button onClick={()=>setNotice("Comments are being prepared for the next build.")}><MessageCircle size={18}/> Comment</button><button onClick={()=>setNotice("Copy the ConnectPH page link to share this community.")}><Send size={17}/> Share</button></div>
          </article>)}
          {filteredPosts.length===0 && <div className="empty card">No posts found. Try another search.</div>}
        </> : <div className="placeholder card"><div className="placeholder-icon"><Sparkles size={24}/></div><h2>{active} is coming soon</h2><p>We're building this part of ConnectPH. The community feed and account system are the first features to launch.</p><button className="primary-btn" onClick={()=>setActive("Home")}>Back to home</button></div>}
      </section>

      <aside className="rightbar">
        <div className="right-title"><h3>People to know</h3><button>See all</button></div>
        {["Mika Rivera","Paolo Cruz","Jessa Lim"].map((n,i)=><div className="person" key={n}><div className={`avatar person-${i}`}>{n[0]}</div><div className="person-info"><b>{n}</b><small>{["Creative soul","Music lover","Coffee & books"][i]}</small></div><button className="add-person" onClick={()=>setNotice("Sign in to send friend requests.")}>＋</button></div>)}
        <div className="trend-card"><div className="trend-top"><Sparkles size={16}/> TRENDING IN CONNECTPH</div><b>#HelloConnectPH</b><span>Start a new conversation</span><b>#NewConnections</b><span>Meet your next friend</span><b>#ShareYourStory</b><span>Your moments matter</span></div>
        <div className="safety-card"><ShieldCheck size={18}/><div><b>Community first</b><p>Be kind, respect privacy, and help keep ConnectPH welcoming.</p><a href="#">Community guidelines ↗</a></div></div>
      </aside>
    </div>

    {!session && configured && <div className="auth-overlay"><form className="auth-card" onSubmit={authenticate}><button type="button" className="auth-close" onClick={()=>setNotice("You can browse the preview without signing in.")}><X size={18}/></button><div className="brand auth-brand"><span className="brand-mark"><Sparkles size={19}/></span>connect<span className="brand-accent">ph</span></div><h2>{authMode==="signup"?"Join your community":"Welcome back"}</h2><p>{authMode==="signup"?"Create an account and find your people.":"Sign in to continue to ConnectPH."}</p>
      {authMode==="signup"&&<><input required value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Full name"/><input required value={username} onChange={e=>setUsername(e.target.value)} placeholder="Username"/></>}
      <input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address"/><input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password (at least 8 characters)"/>
      <button className="primary-btn auth-submit" disabled={busy}>{busy?"Please wait...":authMode==="signup"?"Create account":"Sign in"}</button>{notice&&<small className="auth-notice">{notice}</small>}
      <div className="auth-switch">{authMode==="signup"?"Already have an account?":"New to ConnectPH?"} <button type="button" onClick={()=>{setAuthMode(authMode==="signup"?"login":"signup");setNotice("");}}>{authMode==="signup"?"Sign in":"Create account"}</button></div>
      <small className="terms">By joining, you agree to follow our community guidelines and respect other members.</small>
    </form></div>}
    <footer className="mobile-nav">{nav.slice(0,5).map(item=>{const Icon=item.icon;return <button key={item.name} onClick={()=>setActive(item.name)} className={active===item.name?"mobile-active":""}><Icon size={20}/><small>{item.name}</small></button>})}</footer>
  </main>;
}
