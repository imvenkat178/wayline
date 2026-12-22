import { DomainError } from './journeys.mjs';
// Only the server supplies this context. No HTTP request or model command can
// opt itself into web authority. Draft planning never confirms a saved action.
export function assertChannelAuthority(context,command) {
  if(context?.channel!=='sms')return;
  const allowed=new Set(['search_options','update_constraints','branch_scenario','restore_scenario','compare_options','select_option','explain_option','replace_leg','lock_leg','undo_draft_edit','collect_options','cancel_search','prepare_review','prepare_recovery','advice','trip_status','travel_weather','station_guidance','order_status','clarify']);
  if(!allowed.has(command.op)){const error=new DomainError('Open the authenticated Wayline app to continue this action. No transaction has been submitted.',403,'WEB_CONFIRMATION_REQUIRED');error.protectedPanel=command.op;throw error;}
  context.assertActive?.();
}
