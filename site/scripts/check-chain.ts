/** Probe the live Blockfrost facts the site pulls: cd site && bun scripts/check-chain.ts */
import { fetchBakonFacts } from "../src/chain/bakonChain";

const facts = await fetchBakonFacts();
console.log( JSON.stringify( facts, null, 2 ) );
if( facts.pledgeAda === undefined || facts.epoch === undefined )
    throw new Error( "incomplete facts" );