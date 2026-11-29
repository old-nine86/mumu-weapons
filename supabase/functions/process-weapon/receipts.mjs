// SERVER ONLY. Call after a trusted submission endpoint has independently verified upload ownership.
// This module is NOT a public receipt-minting endpoint. No receipt enters URLs, logs or localStorage.
import { Fault } from '../refine-weapon/core.mjs';
import { hash, sourcePath } from './core.mjs';
export async function issueReceipt(submission,{verifyOwnedSubmission,rpc}){
 const verified=await verifyOwnedSubmission(submission);
 if(!verified||verified.status!=='pending'||typeof verified.weaponId!=='string')throw new Fault('UNAUTHORIZED',401);
 const source=sourcePath(verified.sourcePath);
 const token=[...crypto.getRandomValues(new Uint8Array(32))].map(n=>n.toString(16).padStart(2,'0')).join('');
 const grant=await rpc('issue_weapon_process_grant',{p_weapon:verified.weaponId,p_digest:await hash(new TextEncoder().encode(token)),p_source:source});
 return {weaponId:verified.weaponId,processingReceipt:token,expiresAt:grant.expiresAt};
}
