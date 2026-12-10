import { BookOpen, Home, Languages, Pencil, Layers, Brain, BookMarked, Trophy, Menu, X, Sparkles, Hand, ChartNoAxesCombined, GraduationCap, Settings, UserRound } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { LearnerSwitcher } from '@/modules/learner/components/LearnerSwitcher';

type AppShellProps = { children: ReactNode };
const items = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/visual', label: 'Visual learning', icon: Sparkles },
  { href: '/learn', label: 'Learn A–Z', icon: Languages },
  { href: '/signs', label: 'Sign library', icon: Hand },
  { href: '/practice', label: 'Writing studio', icon: Pencil },
  { href: '/reading', label: 'Reading corner', icon: BookMarked },
  { href: '/games', label: 'Games', icon: Brain },
  { href: '/flashcards', label: 'Word cards', icon: Layers },
  { href: '/quiz', label: 'Sign quiz', icon: Trophy },
  { href: '/progress', label: 'My progress', icon: ChartNoAxesCombined },
  { href: '/stories', label: 'Sign stories', icon: BookOpen },
  { href: '/check', label: 'Camera sign check', icon: Hand },
  { href: '/teacher', label: 'Teacher space', icon: GraduationCap },
];
export function AppShell({ children }: AppShellProps) {
  const [location] = useLocation();
  const [open, setOpen] = useState(false);
  return <div className="sw-app redesigned-app">
    <aside className="sw-sidebar">
      <Link className="sw-brand" href="/"><span className="sw-brand-mark"><BookOpen size={22}/></span><span><span className="sw-brand-name">SignBridge</span><span className="sw-brand-sub">learn • sign • shine</span></span></Link>
      <div className="sidebar-label">YOUR LEARNING SPACE</div>
      <nav aria-label="Main navigation">{items.map(({href,label,icon:Icon})=><Link key={href} href={href} className={`sw-nav-link ${location===href?'sw-nav-link-active':''}`}><Icon size={18}/><span>{label}</span></Link>)}</nav>
      <div className="sidebar-helper"><span>🌟</span><strong>You are doing great!</strong><small>Every little step counts.</small></div>
      <Link href="/settings" className={`sw-nav-link sidebar-settings ${location==='/settings'?'sw-nav-link-active':''}`}><Settings size={18}/> Settings</Link>
    </aside>
    <header className="sw-mobile-top"><Link className="sw-brand" href="/"><span className="sw-brand-mark"><BookOpen size={20}/></span><span><span className="sw-brand-name">SignBridge</span><span className="sw-brand-sub">learn • sign • shine</span></span></Link><button className="sw-menu-toggle" aria-label="Toggle menu" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></header>
    {open&&<nav className="mobile-menu">{items.map(({href,label,icon:Icon})=><Link key={href} href={href} onClick={()=>setOpen(false)}><Icon size={18}/>{label}</Link>)}</nav>}
    <div className="sw-main-area"><div className="sw-main-top"><div><span className="top-kicker">A LITTLE ROOM TO LEARN</span><strong>Let’s make today a learning adventure!</strong></div><div className="top-profile"><span>⭐ {localStorage.getItem('sb-stars')||'0'}</span><span className="profile-avatar">😊</span><LearnerSwitcher /></div></div><div className="sw-shell sw-page-content">{children}</div></div>
    <nav className="mobile-bottom-nav">{[{href:'/',label:'Home',icon:Home},{href:'/visual',label:'Learn',icon:GraduationCap},{href:'/games',label:'Games',icon:Brain},{href:'/progress',label:'Rewards',icon:Trophy},{href:'/teacher',label:'Teacher',icon:UserRound}].map(({href,label,icon:Icon})=><Link key={href} href={href} className={location===href?'active':''}><Icon size={19}/><small>{label}</small></Link>)}</nav>
  </div>;
}
