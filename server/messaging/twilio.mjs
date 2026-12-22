import twilio from 'twilio';
import { DomainError } from '../domain/journeys.mjs';

export function messagingConfig(env=process.env) {
  const enabled=env.SMS_ENABLED==='true';
  const config={enabled,accountSid:env.TWILIO_ACCOUNT_SID,authToken:env.TWILIO_AUTH_TOKEN,serviceSid:env.TWILIO_MESSAGING_SERVICE_SID,number:env.TWILIO_WAYLINE_NUMBER,origin:env.PUBLIC_ORIGIN};
  if(enabled && (!/^AC[\da-f]{32}$/i.test(config.accountSid??'') || !config.authToken || !/^MG[\da-f]{32}$/i.test(config.serviceSid??'') || !/^\+[1-9]\d{7,14}$/.test(config.number??'') || !config.origin || new URL(config.origin).protocol!=='https:'))throw new Error('Enabled SMS requires complete Twilio configuration and an HTTPS PUBLIC_ORIGIN.');
  if(enabled)config.origin=new URL(config.origin).origin;
  return config;
}

export class TwilioMessagingAdapter {
  constructor(config=messagingConfig()) {this.config=config;this.client=config.enabled?twilio(config.accountSid,config.authToken,{timeout:10000,autoRetry:false}):null;}
  verify(req,params) {
    const c=this.config;
    if(!c.enabled)throw new DomainError('SMS is not configured.',503);
    if(!twilio.validateRequest(c.authToken,req.headers['x-twilio-signature']??'',c.origin+req.url,params) || params.AccountSid!==c.accountSid)throw new DomainError('Invalid messaging signature.',403);
  }
  async send(to,body,statusCallback) {
    const message=await this.client.messages.create({to,body,messagingServiceSid:this.config.serviceSid,from:this.config.number,statusCallback});
    return {sid:message.sid,status:message.status};
  }
}
