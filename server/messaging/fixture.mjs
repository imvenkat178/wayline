import { TwilioMessagingAdapter } from './twilio.mjs';
// Explicit dependency injection only; this adapter is never selected by an env
// flag, a public endpoint or a configured production server.
export class FixtureMessagingAdapter extends TwilioMessagingAdapter {
  constructor(){super({enabled:true,accountSid:'AC'+'a'.repeat(32),authToken:'fixture-signature-secret',serviceSid:'MG'+'b'.repeat(32),number:'+16175550100',origin:'https://wayline.example'});this.sent=[];}
  async send(to,body,statusCallback){const message={sid:'SM'+String(this.sent.length+1).padStart(32,'0'),status:'sent',to,body,statusCallback};this.sent.push(message);return message;}
}
