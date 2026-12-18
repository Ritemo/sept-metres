// Socle de Sept Mètres. Toutes les clés de stockage commencent par « sept-metres- » :
// elles ne se mélangent jamais avec celles de Carton Plein (même site, même navigateur).
const SM_PREFIXE = 'sept-metres-';
const smLire = (cle, defaut = null) => { try { const v = localStorage.getItem(SM_PREFIXE + cle); return v === null ? defaut : JSON.parse(v); } catch (e) { return defaut; } };
const smEcrire = (cle, valeur) => { try { localStorage.setItem(SM_PREFIXE + cle, JSON.stringify(valeur)); } catch (e) { } };
// Retour haptique : une impulsion courte et légère, seulement sur un but ou un arrêt (jamais de série)
const smVibrer = () => { try { if (!matchMedia('(prefers-reduced-motion: reduce)').matches && navigator.vibrate) navigator.vibrate(10); } catch (e) { } };
