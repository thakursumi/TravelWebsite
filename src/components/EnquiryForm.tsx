import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, Check, LoaderCircle } from 'lucide-react';
import { submitEnquiry } from '../lib/api';
import type { EnquiryPayload } from '../lib/api';

const enquiryFormSchema = z.object({
  fullName:z.string().trim().min(2,'Please enter your name.').max(100),
  email:z.string().trim().email('Please enter a valid email address.').max(254),
  phone:z.string().trim().min(7,'Please enter a phone number.').max(24).regex(/^[+()\d\s.-]+$/,'Please enter a valid phone number.'),
  travelDate:z.string().optional(),departureCity:z.string().max(100).optional(),adults:z.coerce.number().int().min(1).max(20),children:z.coerce.number().int().min(0).max(20),message:z.string().max(3000).optional(),contactPreference:z.enum(['Email','Phone','WhatsApp']),consentGiven:z.boolean().refine(Boolean,'Please agree to the privacy note.'),website:z.string().max(0).optional(),
});
type FormValues=z.infer<typeof enquiryFormSchema>;

export function EnquiryForm({type='contact',destination='',packageId='',title='Tell us a little about your trip',compact=false}:{type?:'package'|'contact'|'callback';destination?:string;packageId?:string;title?:string;compact?:boolean}){
  const [confirmation,setConfirmation]=useState(''),[apiError,setApiError]=useState('');
  const {register,handleSubmit,formState:{errors,isSubmitting}}=useForm<FormValues>({resolver:zodResolver(enquiryFormSchema),defaultValues:{fullName:'',email:'',phone:'',travelDate:'',departureCity:'',adults:2,children:0,message:'',contactPreference:'Email',consentGiven:false,website:''}});
  async function send(values:FormValues){setApiError('');try{const payload:EnquiryPayload={...values,type,destination,packageId,travelStyle:'',consentGiven:values.consentGiven};const result=await submitEnquiry(payload);setConfirmation(result.referenceNumber)}catch(e){setApiError(e instanceof Error?e.message:'We could not send your request. Please try again.')}}
  if(confirmation)return <div className={`form-confirmation ${compact?'compact':''}`} role="status"><span className="success-icon"><Check size={18}/></span><span className="eyebrow">REQUEST RECEIVED</span><h3>Thank you, {title.includes('trip')?'we have your details':'we have your note'}.</h3><p>Your enquiry has been saved. Your reference is <strong>{confirmation}</strong>. This is a demo request; no booking has been made.</p><button className="text-link" onClick={()=>setConfirmation('')}>Send another enquiry <ArrowRight size={15}/></button></div>;
  return <form className={`enquiry-form ${compact?'compact':''}`} onSubmit={handleSubmit(send)} noValidate>
    {!compact&&<h3>{title}</h3>}
    {destination&&<p className="form-context">Planning a journey to <strong>{destination}</strong></p>}
    <div className="form-grid">
      <div className="form-field"><label htmlFor="enquiry-name">Your name</label><input id="enquiry-name" autoComplete="name" placeholder="Full name" {...register('fullName')}/>{errors.fullName&&<small className="field-error">{errors.fullName.message}</small>}</div>
      <div className="form-field"><label htmlFor="enquiry-phone">Phone number</label><input id="enquiry-phone" type="tel" autoComplete="tel" placeholder="+91" {...register('phone')}/>{errors.phone&&<small className="field-error">{errors.phone.message}</small>}</div>
      <div className="form-field full"><label htmlFor="enquiry-email">Email address</label><input id="enquiry-email" type="email" autoComplete="email" placeholder="you@example.com" {...register('email')}/>{errors.email&&<small className="field-error">{errors.email.message}</small>}</div>
      <div className="form-field"><label htmlFor="enquiry-date">Preferred travel month</label><input id="enquiry-date" type="month" {...register('travelDate')}/></div>
      <div className="form-field"><label htmlFor="enquiry-city">Departure city</label><input id="enquiry-city" placeholder="e.g. Mumbai" {...register('departureCity')}/></div>
      <div className="form-field"><label htmlFor="enquiry-adults">Adults</label><select id="enquiry-adults" {...register('adults',{valueAsNumber:true})}>{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1} {i===0?'adult':'adults'}</option>)}</select></div>
      <div className="form-field"><label htmlFor="enquiry-children">Children</label><select id="enquiry-children" {...register('children',{valueAsNumber:true})}>{Array.from({length:7},(_,i)=><option key={i} value={i}>{i===0?'No children':`${i} ${i===1?'child':'children'}`}</option>)}</select></div>
      <div className="form-field"><label htmlFor="enquiry-contact">Preferred contact</label><select id="enquiry-contact" {...register('contactPreference')}><option>Email</option><option>Phone</option><option>WhatsApp</option></select></div>
      <div className="form-field full"><label htmlFor="enquiry-message">Anything we should know?</label><textarea id="enquiry-message" rows={compact?3:4} placeholder="Your interests, room preferences, or a question..." {...register('message')}/>{errors.message&&<small className="field-error">{errors.message.message}</small>}</div>
    </div>
    <div className="honeypot" aria-hidden="true"><label htmlFor="website">Leave this field empty</label><input id="website" tabIndex={-1} autoComplete="off" {...register('website')}/></div>
    <label className="consent-check"><input type="checkbox" {...register('consentGiven')}/><span>I agree to Aurelia Journeys using these details to respond to my enquiry. This is a demonstration form.</span></label>{errors.consentGiven&&<small className="field-error consent-error">{errors.consentGiven.message}</small>}
    {apiError&&<p className="api-error" role="alert">{apiError}</p>}
    <button type="submit" className="button button-dark form-submit" disabled={isSubmitting}>{isSubmitting?<><LoaderCircle className="spin" size={16}/> Sending securely</>:<>Send enquiry <ArrowRight size={16}/></>}</button>
    <p className="form-note">Sample itinerary and indicative pricing. Final quotation subject to availability.</p>
  </form>;
}
