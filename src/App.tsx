import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { MotionConfig } from 'framer-motion';
import { Footer, Header, PageTransition, WishlistProvider } from './components/Shared';

const Home=lazy(()=>import('./pages/Home'));
const Pages=()=>import('./pages/Pages');
const Destinations=lazy(()=>Pages().then(x=>({default:x.DestinationsPage})));
const Destination=lazy(()=>Pages().then(x=>({default:x.DestinationDetailPage})));
const Packages=lazy(()=>Pages().then(x=>({default:x.PackagesPage})));
const Package=lazy(()=>Pages().then(x=>({default:x.PackageDetailPage})));
const Planner=lazy(()=>Pages().then(x=>({default:x.PlannerPage})));
const Experiences=lazy(()=>Pages().then(x=>({default:x.ExperiencesPage})));
const About=lazy(()=>Pages().then(x=>({default:x.AboutPage})));
const Journal=lazy(()=>Pages().then(x=>({default:x.JournalPage})));
const Article=lazy(()=>Pages().then(x=>({default:x.ArticlePage})));
const Contact=lazy(()=>Pages().then(x=>({default:x.ContactPage})));
const Privacy=lazy(()=>Pages().then(x=>({default:x.PrivacyPage})));
const NotFound=lazy(()=>Pages().then(x=>({default:x.NotFoundPage})));

function Loading(){return <div className="page-loading" role="status"><LoaderCircle className="spin"/><span>Finding your way…</span></div>}
function Site(){const location=useLocation();return <WishlistProvider><Header/><Suspense fallback={<Loading/>}><PageTransition key={location.pathname}><Routes location={location}><Route path="/" element={<Home/>}/><Route path="/destinations" element={<Destinations/>}/><Route path="/destinations/:slug" element={<Destination/>}/><Route path="/packages" element={<Packages/>}/><Route path="/packages/:slug" element={<Package/>}/><Route path="/plan-your-trip" element={<Planner/>}/><Route path="/experiences" element={<Experiences/>}/><Route path="/about" element={<About/>}/><Route path="/journal" element={<Journal/>}/><Route path="/journal/:slug" element={<Article/>}/><Route path="/contact" element={<Contact/>}/><Route path="/privacy" element={<Privacy/>}/><Route path="*" element={<NotFound/>}/></Routes></PageTransition></Suspense><Footer/></WishlistProvider>}
export default function App(){return <BrowserRouter><MotionConfig reducedMotion="user"><Site/></MotionConfig></BrowserRouter>}
