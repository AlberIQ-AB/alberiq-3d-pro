import {isIPv4} from 'node:net';
const maxBytes = 32768;

function missing() {
  return {at: Date.now(), watts: null, kWh: null, price: null};
}

export async function readPrinterMeter({meterIp,meterMac:device},request = fetch) {
  if(!isIPv4(meterIp)||!/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(meterIp)||!/^[A-F0-9]{12}$/.test(device))return missing();
  const endpoint='http://'+meterIp+'/rpc/Shelly.GetStatus';
  try {
    const response = await request(endpoint, {
      method: 'GET', redirect: 'error', credentials: 'omit',
      cache: 'no-store', signal: AbortSignal.timeout(3500)
    });
    if (!response.ok || Number(response.headers.get('content-length')) > maxBytes) {
      await response.body?.cancel();
      return missing();
    }
    const chunks = [];
    let length = 0;
    for await (const chunk of response.body) {
      length += chunk.length;
      if (length > maxBytes) return missing();
      chunks.push(chunk);
    }
    const status = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    const output = status?.['switch:0'];
    // Read identity and counters in the same response, even after a DHCP change.
    if (status?.sys?.mac !== device || output?.id !== 0) return missing();
    const watts = output.apower;
    const wh = output.aenergy?.total;
    if (!Number.isFinite(watts) || watts < 0 || !Number.isFinite(wh) || wh < 0) return missing();
    return {at: Date.now(), watts, kWh: wh / 1000, price: null};
  } catch {
    return missing();
  }
}
