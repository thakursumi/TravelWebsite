import { useEffect, useMemo, useRef, useState, createContext, useContext, type ReactNode, type FormEvent } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUp, Bookmark, Check, Compass, Heart, Menu, Search, X } from 'lucide-react';
import { articles, destinations, formatINR, packages, travelStyles } from '../data/travel';

function keepFocusInside(event:KeyboardEvent,container:HTMLElement|null){
  if(event.key!=='Tab'||!container)return;
  const nodes=[...container.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(node=>node.offsetParent!==null);
  if(!nodes.length){event.preventDefault();return}
  const first=nodes[0],last=nodes[nodes.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
}

export function useSEO(title: string, description: string) {
  useEffect(() => {
    document.title = `${title} | Aurelia Journeys`;
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name','description'); document.head.append(meta); }
    meta.setAttribute('content', description);
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical); }
    canonical.href = `${window.location.origin}${window.location.pathname}`;
    const setMeta=(selector:string,key:string,value:string)=>{let tag=document.querySelector(selector) as HTMLMetaElement|null;if(!tag){tag=document.createElement('meta');tag.setAttribute(selector.includes('property=')?'property':'name',key);document.head.append(tag)}tag.setAttribute('content',value)};
    setMeta('meta[property="og:title"]','og:title',`${title} | Aurelia Journeys`);
    setMeta('meta[property="og:description"]','og:description',description);
    setMeta('meta[property="og:type"]','og:type','website');
    setMeta('meta[name="twitter:card"]','twitter:card','summary_large_image');
    setMeta('meta[name="twitter:title"]','twitter:title',`${title} | Aurelia Journeys`);
    setMeta('meta[name="twitter:description"]','twitter:description',description);
  }, [title, description]);
}

export function Reveal({ children, className = '', delay = 0 }: {children:ReactNode;className?:string;delay?:number}) {
  const reduce = useReducedMotion();
  return <motion.div className={className} initial={reduce ? false : {opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.12}} transition={{duration:reduce?0:.6,delay:reduce?0:delay,ease:[.22,.8,.24,1]}}>{children}</motion.div>;
}

export function Image({src,alt,className='',loading='lazy',...props}:{src:string;alt:string;className?:string;loading?:'lazy'|'eager';[key:string]:unknown}) {
  const [failed,setFailed]=useState(false);
  return <img src={failed?'/icons/favicon.svg':src} alt={alt} className={className} loading={loading} onError={()=>setFailed(true)} {...props} />;
}

export function Brand({light=false,className=''}:{light?:boolean;className?:string}) {
  return <Link to="/" aria-label="Aurelia Journeys home" className={`brand ${className}`}><img src={`/icons/logo-${light?'light':'dark'}.svg`} alt="Aurelia Journeys" /></Link>;
}

type WishCtx = { saved:string[]; toggle:(id:string)=>void; has:(id:string)=>boolean; open:()=>void };
const WishContext = createContext<WishCtx | null>(null);
export function WishlistProvider({children}:{children:ReactNode}) {
  const [saved,setSaved]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem('aurelia-wishlist')||'[]')}catch{return []}});
  const [drawer,setDrawer]=useState(false);
  useEffect(()=>{localStorage.setItem('aurelia-wishlist',JSON.stringify(saved))},[saved]);
  const ctx=useMemo<WishCtx>(()=>({saved,toggle:(id)=>setSaved(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id]),has:(id)=>saved.includes(id),open:()=>setDrawer(true)}),[saved]);
  return <WishContext.Provider value={ctx}>{children}<WishDrawer open={drawer} close={()=>setDrawer(false)} saved={saved} toggle={ctx.toggle}/></WishContext.Provider>;
}
export function useWishlist(){const value=useContext(WishContext);if(!value)throw new Error('WishlistProvider missing');return value;}

function WishDrawer({open,close,saved,toggle}:{open:boolean;close:()=>void;saved:string[];toggle:(id:string)=>void}){
  const panelRef=useRef<HTMLElement>(null);
  useEffect(()=>{if(!open)return;const previous=document.body.style.overflow,returnFocus=document.activeElement as HTMLElement|null;document.body.style.overflow='hidden';panelRef.current?.querySelector<HTMLElement>('.drawer-head button')?.focus();const key=(event:KeyboardEvent)=>{if(event.key==='Escape')close();else keepFocusInside(event,panelRef.current)};document.addEventListener('keydown',key);return()=>{document.body.style.overflow=previous;document.removeEventListener('keydown',key);returnFocus?.focus()}},[open,close]);
  const items=saved.map(id=>{const [type,slug]=id.split(':');return type==='destination'?{id,title:destinations.find(x=>x.slug===slug)?.name||slug,href:`/destinations/${slug}`,image:destinations.find(x=>x.slug===slug)?.image}:{id,title:packages.find(x=>x.slug===slug)?.title||slug,href:`/packages/${slug}`,image:packages.find(x=>x.slug===slug)?.heroImage}});
  return <AnimatePresence>{open&&<><motion.button className="drawer-scrim" aria-label="Close saved journeys" onClick={close} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}/><motion.aside ref={panelRef} className="side-drawer" role="dialog" aria-modal="true" aria-labelledby="wish-title" initial={{x:'100%'}} animate={{x:0}} exit={{x:'100%'}} transition={{duration:.32,ease:[.22,.8,.24,1]}}><div className="drawer-head"><div><span className="eyebrow">YOUR COLLECTION</span><h2 id="wish-title">Saved journeys</h2></div><button className="icon-button" onClick={close} aria-label="Close saved journeys"><X/></button></div>{items.length?<div className="drawer-items">{items.map(item=><div className="drawer-item" key={item.id}><Link to={item.href} onClick={close}><Image src={item.image||'/icons/favicon.svg'} alt=""/><span>{item.title}</span></Link><button aria-label={`Remove ${item.title}`} onClick={()=>toggle(item.id)}><X size={16}/></button></div>)}</div>:<div className="drawer-empty"><Bookmark size={28}/><p>Your collection is waiting.</p><span>Save a place or journey to keep it close.</span><Link className="text-link" to="/destinations" onClick={close}>Explore destinations <ArrowRight size={15}/></Link></div>}<Link className="button button-dark drawer-cta" to="/plan-your-trip" onClick={close}>Plan a journey <ArrowRight size={16}/></Link></motion.aside></>}</AnimatePresence>;
}

function SearchDialog({open,close}:{open:boolean;close:()=>void}) {
  const [query,setQuery]=useState('');
  const panelRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(!open)return;const previous=document.body.style.overflow,returnFocus=document.activeElement as HTMLElement|null;document.body.style.overflow='hidden';panelRef.current?.querySelector<HTMLElement>('input')?.focus();const key=(event:KeyboardEvent)=>{if(event.key==='Escape')close();else keepFocusInside(event,panelRef.current)};document.addEventListener('keydown',key);return()=>{document.body.style.overflow=previous;document.removeEventListener('keydown',key);returnFocus?.focus()}},[open,close]);
  const results=useMemo(()=>{const q=query.toLowerCase().trim();if(!q)return [...destinations.slice(0,3).map(d=>({title:d.name,type:'Destination',href:`/destinations/${d.slug}`})),...packages.slice(0,3).map(p=>({title:p.title,type:'Journey',href:`/packages/${p.slug}`}))];return [...destinations.map(d=>({title:d.name,type:'Destination',href:`/destinations/${d.slug}`})),...packages.map(p=>({title:p.title,type:'Journey',href:`/packages/${p.slug}`})),...travelStyles.map(s=>({title:s.title,type:'Travel style',href:`/experiences?style=${s.id}`})),...articles.map(a=>({title:a.title,type:'Journal',href:`/journal/${a.slug}`}))].filter(x=>x.title.toLowerCase().includes(q)).slice(0,8)},[query]);
  return <AnimatePresence>{open&&<motion.div className="search-backdrop" role="dialog" aria-modal="true" aria-label="Search Aurelia Journeys" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onMouseDown={e=>e.target===e.currentTarget&&close()}><motion.div ref={panelRef} className="search-panel" initial={{y:-18,opacity:0}} animate={{y:0,opacity:1}} exit={{y:-12,opacity:0}}><div className="search-line"><Search size={20}/><input placeholder="Where would you like to go?" value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search destinations, journeys and stories"/><button className="icon-button" onClick={close} aria-label="Close search"><X/></button></div><p className="eyebrow search-caption">{query?'SEARCH RESULTS':'A LITTLE INSPIRATION'}</p><div className="search-results">{results.length?results.map((result,i)=><Link key={`${result.href}-${i}`} to={result.href} onClick={close}><span>{result.title}</span><small>{result.type}</small><ArrowRight size={16}/></Link>):<p className="muted">No journeys found. Try a destination or travel style.</p>}</div><span className="search-foot">Press <kbd>ESC</kbd> to close</span></motion.div></motion.div>}</AnimatePresence>;
}

export function Header(){
  const [scrolled,setScrolled]=useState(window.scrollY>40||window.location.pathname!=='/'),[menu,setMenu]=useState(false),[search,setSearch]=useState(false);
  const location=useLocation(),wishlist=useWishlist();
  useEffect(()=>{const onScroll=()=>setScrolled(window.scrollY>40||location.pathname!=='/');onScroll();window.addEventListener('scroll',onScroll,{passive:true});return()=>window.removeEventListener('scroll',onScroll)},[location.pathname]);
  useEffect(()=>{setMenu(false);setSearch(false);window.scrollTo({top:0,behavior:'instant' as ScrollBehavior})},[location.pathname]);
  const mobileNavRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(!menu)return;const old=document.body.style.overflow,returnFocus=document.activeElement as HTMLElement|null;document.body.style.overflow='hidden';mobileNavRef.current?.querySelector<HTMLElement>('button')?.focus();const key=(event:KeyboardEvent)=>{if(event.key==='Escape')setMenu(false);else keepFocusInside(event,mobileNavRef.current)};document.addEventListener('keydown',key);return()=>{document.body.style.overflow=old;document.removeEventListener('keydown',key);returnFocus?.focus()}},[menu]);
  return <><header className={`site-header ${scrolled?'is-scrolled':''}`}><div className="nav-inner"><Brand light={!scrolled}/><nav className="desktop-nav" aria-label="Main navigation"><NavLink to="/destinations">Destinations</NavLink><NavLink to="/packages">Journeys</NavLink><NavLink to="/experiences">Experiences</NavLink><NavLink to="/about">Our story</NavLink><NavLink to="/journal">Journal</NavLink></nav><div className="nav-actions"><button className="header-icon" onClick={()=>setSearch(true)} aria-label="Search"><Search size={19}/></button><button className="header-icon wishlist-nav" onClick={wishlist.open} aria-label={`Saved journeys${wishlist.saved.length?`, ${wishlist.saved.length} saved`:''}`}><Heart size={19}/>{wishlist.saved.length>0&&<i>{wishlist.saved.length}</i>}</button><Link to="/plan-your-trip" className="nav-plan">Plan your trip <ArrowRight size={15}/></Link><button className="mobile-menu-button" onClick={()=>setMenu(true)} aria-label="Open navigation"><Menu/></button></div></div></header>
    <AnimatePresence>{menu&&<motion.div ref={mobileNavRef} className="mobile-nav" role="dialog" aria-modal="true" aria-label="Navigation" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}><div className="mobile-nav-head"><Brand light/><button className="icon-button light-icon" aria-label="Close navigation" onClick={()=>setMenu(false)}><X/></button></div><nav>{[['Destinations','/destinations'],['Journeys','/packages'],['Experiences','/experiences'],['Our story','/about'],['Journal','/journal']].map(([label,href],i)=><motion.div key={href} initial={{opacity:0,x:18}} animate={{opacity:1,x:0}} transition={{delay:.06*i}}><Link to={href}>{label}<ArrowRight size={20}/></Link></motion.div>)}</nav><div className="mobile-nav-bottom"><button onClick={()=>{setMenu(false);setSearch(true)}}><Search size={18}/> Search the collection</button><button onClick={()=>{setMenu(false);wishlist.open()}}><Heart size={18}/> Saved journeys ({wishlist.saved.length})</button><Link className="button button-gold" to="/plan-your-trip">Design my journey <ArrowRight size={16}/></Link></div></motion.div>}</AnimatePresence>
    <SearchDialog open={search} close={()=>setSearch(false)}/></>;
}

export function Footer(){
  const [email,setEmail]=useState(''),[saved,setSaved]=useState(false),[error,setError]=useState('');
  function subscribe(event:FormEvent){event.preventDefault();if(!/^\S+@\S+\.\S+$/.test(email)){setError('Enter a valid email address.');return}localStorage.setItem('aurelia-newsletter-request',email);setSaved(true);setError('');}
  return <footer className="site-footer"><div className="footer-main"><div className="footer-brand"><Brand light/><p>Thoughtfully crafted journeys to remarkable places. Beyond destinations. Into extraordinary.</p><div className="social-links"><a href="https://www.instagram.com/" aria-label="Instagram" target="_blank" rel="noreferrer">ig</a><a href="https://www.pinterest.com/" aria-label="Pinterest" target="_blank" rel="noreferrer">p</a></div></div><div className="footer-column"><span className="eyebrow">EXPLORE</span><Link to="/destinations">Destinations</Link><Link to="/packages">Journeys</Link><Link to="/experiences">Travel styles</Link><Link to="/journal">Travel journal</Link></div><div className="footer-column"><span className="eyebrow">AURELIA</span><Link to="/about">Our story</Link><Link to="/plan-your-trip">Bespoke planning</Link><Link to="/contact">Contact</Link><a href="/privacy">Privacy note</a></div><div className="footer-news"><span className="eyebrow">NOTES FROM ELSEWHERE</span><h3>A little inspiration,<br/>now and then.</h3><form onSubmit={subscribe}><label htmlFor="footer-email">Your email address</label><div><input id="footer-email" type="email" placeholder="you@example.com" value={email} onChange={e=>{setEmail(e.target.value);setSaved(false);setError('')}}/><button type="submit" aria-label="Save email preference"><ArrowRight/></button></div></form><p role="status" className="newsletter-note">{error|| (saved?'Your update preference is saved on this device.':'This demo stores your request on this device.')}</p></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Aurelia Journeys</span><span>Original demonstration brand · Indicative prices only</span><button onClick={()=>window.scrollTo({top:0,behavior:'smooth'})}>Back to top <ArrowUp size={15}/></button></div></footer>;
}

export function PageTransition({children}:{children:ReactNode}){const reduce=useReducedMotion();return <motion.main initial={reduce?false:{opacity:0,y:7}} animate={{opacity:1,y:0}} transition={{duration:reduce?0:.38,ease:'easeOut'}}>{children}</motion.main>}

export function Eyebrow({children,className=''}:{children:ReactNode;className?:string}){return <span className={`eyebrow ${className}`}>{children}</span>}
export function SectionTitle({eyebrow,title,copy,light=false}:{eyebrow?:string;title:ReactNode;copy?:string;light?:boolean}){return <div className={`section-title ${light?'light':''}`}>{eyebrow&&<Eyebrow>{eyebrow}</Eyebrow>}<h2>{title}</h2>{copy&&<p>{copy}</p>}</div>}
export function ButtonLink({to,children,variant='dark',className=''}:{to:string;children:ReactNode;variant?:'dark'|'light'|'outline'|'gold';className?:string}){return <Link className={`button button-${variant} ${className}`} to={to}>{children}<ArrowRight size={16}/></Link>}

export function PackageCard({item,index=0}:{item:typeof packages[number];index?:number}){
  const wish=useWishlist(), id=`package:${item.slug}`, active=wish.has(id);
  return <motion.article className="package-card" whileHover={{y:-5}} transition={{duration:.22}}><Link to={`/packages/${item.slug}`} className="package-image-link" aria-label={`View ${item.title}`}><Image src={item.heroImage} alt={`${destinations.find(d=>d.id===item.destinationId)?.name||item.country} landscape`} className="package-image" loading={index<2?'eager':'lazy'}/><span className="image-shade"/><span className="package-tag">{item.category}</span></Link><button className={`save-button ${active?'is-saved':''}`} aria-label={active?'Remove from saved journeys':'Save journey'} aria-pressed={active} onClick={()=>wish.toggle(id)}><Heart size={17} fill={active?'currentColor':'none'}/></button><div className="package-body"><span className="package-place">{item.country} <i>·</i> {item.durationNights} nights / {item.durationDays} days</span><Link to={`/packages/${item.slug}`} className="package-title">{item.title}</Link><p className="package-summary">{item.summary}</p><div className="package-highlight-row">{item.highlights.slice(0,2).map(tag=><span key={tag}><Check size={12}/>{tag}</span>)}</div><div className="package-foot"><div><small>ILLUSTRATIVE FROM</small><strong>{formatINR(item.priceFromINR)} <small>/ person</small></strong></div><Link to={`/packages/${item.slug}`} aria-label={`Explore ${item.title}`}><ArrowRight size={18}/></Link></div></div></motion.article>;
}

export function DestinationCard({item,featured=false,number}:{item:typeof destinations[number];featured?:boolean;number?:string}){
  const wish=useWishlist(),id=`destination:${item.slug}`,active=wish.has(id);
  return <article className={`destination-card ${featured?'destination-featured':''}`}><Link to={`/destinations/${item.slug}`} className="destination-link"><Image src={item.image} alt={`${item.name}, ${item.country}`} className="destination-image"/><span className="image-shade"/><div className="destination-copy">{number&&<span className="tile-number">{number}</span>}<span className="destination-place">{item.country} · {item.region}</span><h3>{item.name}</h3><p>{item.tagline}</p><span className="destination-arrow"><ArrowRight size={18}/></span></div></Link><button className={`save-button destination-save ${active?'is-saved':''}`} aria-label={active?'Remove saved destination':'Save destination'} aria-pressed={active} onClick={()=>wish.toggle(id)}><Heart size={17} fill={active?'currentColor':'none'}/></button></article>;
}

export function JournalCard({article}:{article:typeof articles[number]}){return <article className="journal-card"><Link to={`/journal/${article.slug}`}><div className="journal-image-wrap"><Image src={article.image} alt={article.title} className="journal-image"/><span className="journal-open"><ArrowRight size={17}/></span></div><span className="journal-meta">{article.category} <i>·</i> {article.readingTime} min read</span><h3>{article.title}</h3><p>{article.excerpt}</p></Link></article>}

export function ScrollCue(){return <a className="scroll-cue" href="#discover"><span>SCROLL TO DISCOVER</span><ArrowDown size={15}/></a>}

export function EmptyState({title,copy,reset}:{title:string;copy:string;reset?:()=>void}){return <div className="empty-state"><Compass size={28}/><h3>{title}</h3><p>{copy}</p>{reset&&<button className="text-link" onClick={reset}>Clear filters <ArrowRight size={15}/></button>}</div>}
