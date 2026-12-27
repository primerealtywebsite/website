import "server-only";
import { read, write, hash, StudioError, studioMode } from "@/lib/listing-studio/store";
import { integratedBillingMode } from "./integrated-billing-config";
import type { BillingStore, FutureBillingRecord } from "./future-billing";
/** Local isolated testing only; not attached to a live account, route, or production ledger. */
export function isolatedBillingStore():BillingStore{
 if(studioMode()!=="local"||process.env.FUTURE_BILLING_TEST!=="1"||process.env.STRIPE_SECRET_KEY)throw Error("Billing test ledger is disabled");
 const key=(id:string)=>"future_billing_test_"+hash(id);
 return {
  read:id=>read<FutureBillingRecord>(key(id)),
  async cas(id,expected,record){
   try{await write(key(id),record,expected);return true;}
   catch(e){if(e instanceof StudioError&&e.status===409)return false;throw e;}
  }
 };
}

/** Separate immutable live namespace; the local test ledger cannot be promoted. */
export function productionBillingStore():BillingStore{
 if(integratedBillingMode()!=="live")throw Error("Production billing ledger not released");
 const key=(id:string)=>"future_billing_live_"+hash(id);
 return {
  read:id=>read<FutureBillingRecord>(key(id)),
  async cas(id,expected,record){
   if(!record.livemode)throw Error("Sandbox record cannot enter live ledger");
   try{await write(key(id),record,expected);return true;}
   catch(e){if(e instanceof StudioError&&e.status===409)return false;throw e;}
  }
 };
}
