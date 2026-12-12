const STORE = 'avec-bebe-profile-v2';
const OLD_STORE = 'avec-bebe-profile-v1';
const $ = (id) => document.getElementById(id);
let profile = loadProfile();
let toastTimer;
let activeScenario = 'outing';
let lastResult = null;
let lastScenario = null;

const SCENARIOS = {
  outing: {title: 'Petite sortie', short: 'Destination', coordinates: null, address: ''},
  pediatrician: {title: 'Pédiatre · Paris 13ᵉ', short: 'Cabinet de pédiatrie', coordinates: {lat: 48.8270303, lon: 2.3544816}, address: '11 rue Henri Michaux, 75013 Paris'},
  emergency: {title: 'Urgences pédiatriques · Orsay', short: 'Hôpital Paris-Saclay', coordinates: {lat: 48.7177774, lon: 2.1919964}, address: '1 rue de l’hôpital, 91400 Orsay'}
};

function loadProfile() {
  let data = {};
  try {
    data = JSON.parse(localStorage.getItem(STORE) || localStorage.getItem(OLD_STORE) || '{}');
    if (!data || typeof data !== 'object' || Array.isArray(data)) data = {};
  } catch { data = {}; }
  delete data.homeAddress;
  delete data.address;
  const clean = {
    birthDate: String(data.birthDate || data.childBirthDate || ''),
    heightCm: Number(data.heightCm) || null,
    weightKg: Number(data.weightKg) || null,
    trustedPhone: String(data.trustedPhone || data.emergencyContactPhone || ''),
    uberClientId: String(data.uberClientId || '')
  };
  localStorage.removeItem(OLD_STORE);
  try { localStorage.setItem(STORE, JSON.stringify(clean)); } catch {}
  return clean;
}

function persistProfile(next) {
  profile = {...profile, ...next};
  delete profile.homeAddress;
  try { localStorage.setItem(STORE, JSON.stringify(profile)); } catch {}
  renderProfile();
}

function ageLabel(iso) {
  if (!iso) return 'Profil bébé à configurer';
  const birth = new Date(iso + 'T12:00:00');
  const now = new Date();
  if (Number.isNaN(+birth) || birth > now) return 'Vérifiez la date de naissance';
  let months = (now.getFullYear() - birth.getFullYear()) * 12 + now.getMonth() - birth.getMonth();
  if (now.getDate() < birth.getDate()) months -= 1;
  if (months < 0) return 'Vérifiez la date de naissance';
  if (months < 24) return months + ' mois · profil bébé';
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return years + ' an' + (years > 1 ? 's' : '') + (rest ? ' et ' + rest + ' mois' : '') + ' · profil enfant';
}

function seatFitMessage() {
  const height = Number(profile.heightCm);
  if (height && height < 40) return 'Taille inférieure à 40 cm : vérifiez avec G7 qu’un siège adapté est disponible. Pour un tout petit bébé, un siège coque personnel peut être nécessaire.';
  if (height > 105) return 'Au-delà de 105 cm, demandez à G7 quel siège est adapté à votre enfant.';
  if (height >= 40) return 'La gamme de sièges annoncée par G7 couvre 40 à 105 cm. Confirmez le modèle, la taille et l’installation dos à la route avec le chauffeur.';
  return 'G7 indique des sièges i-Size pour 40 à 105 cm. Renseignez la taille de bébé et confirmez le siège exact avant de commander.';
}

function renderProfile() {
  $('babyAge').textContent = ageLabel(profile.birthDate);
  $('smsTest').href = smsUrl(profile.trustedPhone, 'urgence bébé test');
  $('uberSetupStatus').textContent = profile.uberClientId.trim()
    ? 'Un Client ID est enregistré sur cet appareil. Cochez la case du siège auto adapté, puis relancez la comparaison pour voir le lien Uber prérempli.'
    : 'Client ID Uber non enregistré sur cet appareil. Le champ se trouve dans Réglages.';
}

function smsUrl(phone, message) {
  const cleanPhone = String(phone || '').replace(/[^\d+]/g, '');
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const separator = ios && cleanPhone ? '&' : '?';
  return 'sms:' + cleanPhone + separator + 'body=' + encodeURIComponent(message);
}

function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
}
function openModal(id) { $(id).hidden = false; document.body.style.overflow = 'hidden'; }
function closeModals() { document.querySelectorAll('.modal-backdrop').forEach((el) => { el.hidden = true; }); document.body.style.overflow = ''; }
function fillForm() {
  $('birthDate').value = profile.birthDate || '';
  $('babyHeight').value = profile.heightCm || '';
  $('babyWeight').value = profile.weightKg || '';
  $('trustedPhone').value = profile.trustedPhone || '';
  $('uberClientId').value = profile.uberClientId || '';
}

function setScenario(key) {
  activeScenario = key;
  document.querySelectorAll('[data-scenario]').forEach((button) => {
    const active = button.dataset.scenario === key;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  $('outingPanel').hidden = key !== 'outing';
  $('pediatricianPanel').hidden = key !== 'pediatrician';
  $('emergencyPanel').hidden = key !== 'emergency';
  $('results').hidden = true;
  $('statusMessage').textContent = '';
  $('emergencyAdvice').checked = false;
  $('compareButton').disabled = key === 'emergency';
  $('priority').disabled = key === 'emergency';
}

async function getCurrentPosition() {
  if (!navigator.geolocation) throw new Error('Ce navigateur ne permet pas la géolocalisation.');
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({lat: position.coords.latitude, lon: position.coords.longitude}),
      (error) => {
        if (error.code === error.PERMISSION_DENIED) reject(new Error('Autorisez la position pour ce site dans les réglages du navigateur, puis réessayez.'));
        else if (error.code === error.TIMEOUT) reject(new Error('La position met trop de temps à répondre. Réessayez près d’une fenêtre ou activez le GPS.'));
        else reject(new Error('Position indisponible. Vérifiez le GPS et réessayez.'));
      },
      {enableHighAccuracy: true, timeout: 18000, maximumAge: 0}
    );
  });
}

async function geocodeDestination(query) {
  const params = new URLSearchParams({format: 'jsonv2', limit: '1', q: query});
  const response = await fetch('https://nominatim.openstreetmap.org/search?' + params.toString(), {headers: {'Accept-Language': 'fr'}});
  if (!response.ok) throw new Error('La recherche de destination est momentanément indisponible.');
  const results = await response.json();
  if (!results.length) throw new Error('Destination introuvable. Essayez avec une adresse plus précise.');
  return {lat: Number(results[0].lat), lon: Number(results[0].lon), address: results[0].display_name};
}

function distanceKm(a, b) {
  const radians = (value) => value * Math.PI / 180;
  const dLat = radians(b.lat - a.lat);
  const dLon = radians(b.lon - a.lon);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
function euro(value) { return new Intl.NumberFormat('fr-FR', {style: 'currency', currency: 'EUR', maximumFractionDigits: 0}).format(value); }

function googleMapsUrl(origin, destination, mode) {
  const query = new URLSearchParams({api: '1', origin: origin.lat + ',' + origin.lon, destination: destination.lat + ',' + destination.lon, travelmode: mode});
  return 'https://www.google.com/maps/dir/?' + query.toString();
}
function uberUrl(origin, destination, destinationLabel) {
  const pickup = {latitude: origin.lat, longitude: origin.lon, addressLine1: 'Position actuelle', addressLine2: 'GPS de cet appareil'};
  const dropoff = {latitude: destination.lat, longitude: destination.lon, addressLine1: destinationLabel, addressLine2: destination.address};
  const url = new URL('https://m.uber.com/looking/');
  url.searchParams.set('client_id', profile.uberClientId.trim());
  url.searchParams.set('pickup', JSON.stringify(pickup));
  url.searchParams.set('drop[0]', JSON.stringify(dropoff));
  return url.toString();
}

function renderResults(origin, destination, scenario) {
  const directKm = distanceKm(origin, destination);
  const roadKm = directKm * 1.35;
  const taxiMin = Math.max(8, 2.70 + roadKm * 1.01);
  const taxiMax = Math.max(8, 2.70 + roadKm * 3.03);
  const transitUrl = googleMapsUrl(origin, destination, 'transit');
  const driveUrl = googleMapsUrl(origin, destination, 'driving');
  const uber = profile.uberClientId.trim() ? uberUrl(origin, destination, scenario.short) : null;
  $('resultsTitle').textContent = scenario.title;
  $('originBadge').textContent = 'Départ GPS · ' + origin.lat.toFixed(4) + ', ' + origin.lon.toFixed(4);

  let recommendation;
  if (activeScenario === 'emergency') {
    recommendation = '<strong>Priorité : suivez les consignes du 15 ou du 112.</strong><span>Seulement si les secours vous ont conseillé un trajet autonome : G7 Famille peut être demandé avec un siège confirmé et adapté. Aucun temps de prise en charge ni trafic n’est connu ici.</span>';
  } else if ($('priority').value === 'price') {
    recommendation = '<strong>Option estimée la moins chère : transports en commun.</strong><span>Un ticket adulte coûte 2,05 à 2,55 € selon le mode ; votre bébé de moins de 4 ans voyage gratuitement. Confirmez qu’un itinéraire existe dans Maps.</span>';
  } else {
    recommendation = '<strong>Option directe à privilégier : un taxi avec siège confirmé.</strong><span>Demandez G7 Famille et confirmez la taille et l’installation du siège. Le prix et la disponibilité ne sont pas connus avant le devis.</span>';
  }
  $('recommendation').innerHTML = recommendation;

  const transitCard = '<article class="option-card"><div class="option-top"><span class="mode-icon mode-transit">⇄</span><div class="option-name"><h4>Transports en commun</h4><small>Itinéraire et horaires dans Google Maps</small></div><strong class="option-price">2,05–2,55 €<small>adulte · bébé gratuit (&lt; 4 ans)</small></strong></div><p>Le prix adulte dépend du ticket nécessaire ; un abonnement existant peut modifier le coût. Aucun trajet ni horaire en temps réel n’est calculé ici.</p><a class="button button-primary" href="' + transitUrl + '" target="_blank" rel="noopener">Voir l’itinéraire prérempli ↗</a></article>';
  const taxiCard = '<article class="option-card"><div class="option-top"><span class="mode-icon mode-taxi">↗</span><div class="option-name"><h4>Taxi · G7 Famille</h4><small>Siège bébé à demander et confirmer</small></div><strong class="option-price">' + euro(taxiMin) + '–' + euro(taxiMax) + '<small>fourchette indicative</small></strong></div><p>Approximation locale : distance routière évaluée depuis la distance directe, prise en charge 2,70 €, tarifs Essonne de 1,01 à 3,03 €/km, minimum 8 €. Devis réel selon circulation, attente, horaire et trajet.</p><p class="seat-fit" id="seatFitHint"></p><div class="button-row"><a class="button button-primary" href="https://www.g7.fr/commande-taxis" target="_blank" rel="noopener">Ouvrir G7 · devis et commande ↗</a><a class="button button-light" href="' + driveUrl + '" target="_blank" rel="noopener">Voir le trajet routier ↗</a><button class="button button-light" data-copy-trip>Copier trajet pour G7</button></div><small class="provider-note">G7 ne fournit pas de lien public prérempli pour les adresses. Dans G7, choisissez « Ma position » et saisissez la destination. Le bouton ci-dessus copie aussi le départ GPS et la destination.</small></article>';
  const uberCard = !$('uberSeat').checked
    ? '<article class="option-card option-disabled"><div class="option-top"><span class="mode-icon mode-uber">U</span><div class="option-name"><h4>Uber</h4><small>Pas de siège bébé confirmé</small></div><strong class="option-price">Non estimé</strong></div><p>Ce comparateur ne recommande pas Uber sans siège auto adapté fourni par vous. Cochez la case plus haut seulement si vous l’avez avec vous.</p></article>'
    : profile.uberClientId.trim()
      ? '<article class="option-card"><div class="option-top"><span class="mode-icon mode-uber">U</span><div class="option-name"><h4>Uber · avec votre siège auto</h4><small>Position GPS et destination préremplies</small></div><strong class="option-price">Devis Uber<small>affiché par Uber</small></strong></div><p>Le lien ne donne pas accès au prix en direct. Vérifiez la catégorie, le prix final et l’installation du siège avant de confirmer.</p><a class="button button-dark" href="' + uber + '" target="_blank" rel="noopener">Ouvrir Uber avec ce trajet ↗</a></article>'
      : '<article class="option-card"><div class="option-top"><span class="mode-icon mode-uber">U</span><div class="option-name"><h4>Uber · préremplissage à configurer</h4><small>Il manque le Client ID Uber</small></div><strong class="option-price">Devis Uber<small>dans Uber</small></strong></div><p>Ajoutez votre identifiant Uber dans Réglages pour préremplir le départ GPS et la destination. Sans lui, ce bouton ouvre seulement Uber.</p><div class="button-row"><a class="button button-dark" href="https://m.uber.com/" target="_blank" rel="noopener">Ouvrir Uber ↗</a><a class="button button-light" href="https://developer.uber.com/" target="_blank" rel="noopener">Créer un identifiant ↗</a></div></article>';

  $('optionList').innerHTML = activeScenario === 'emergency'
    ? taxiCard + uberCard + '<article class="option-card emergency-transit"><div class="option-name"><h4>Transports en commun</h4><p>Non recommandés par ce comparateur en situation d’urgence. Demandez au 15 ou au 112 quel transport prendre.</p></div></article>'
    : transitCard + taxiCard + uberCard;
  $('seatFitHint').textContent = seatFitMessage();
  $('results').hidden = false;
  $('estimateDisclaimer').textContent = activeScenario === 'emergency'
    ? 'Les secours restent prioritaires. Ces liens sont des options de trajet autonome seulement si le 15 ou le 112 vous l’a conseillé. Prix, sécurité du siège et disponibilité doivent être confirmés auprès du transporteur.'
    : 'Estimations sans données de trafic ni disponibilité en direct. Vérifiez le trajet, le devis et le siège dans le service choisi avant de partir. Les coordonnées GPS ne sont envoyées à un fournisseur qu’après votre clic.';
  $('results').scrollIntoView({behavior: 'smooth', block: 'start'});
  lastResult = {origin, destination};
  lastScenario = scenario;
}

function setStatus(message, isError) {
  $('statusMessage').textContent = message;
  $('statusMessage').classList.toggle('is-error', Boolean(isError));
}
async function compare() {
  if (activeScenario === 'emergency' && !$('emergencyAdvice').checked) {
    setStatus('Appelez d’abord le 15 ou le 112. Cochez la case seulement après avoir reçu la consigne de vous déplacer par vos propres moyens.', true);
    return;
  }
  if (activeScenario === 'outing' && !$('outingDestination').value.trim()) {
    $('outingDestination').focus();
    setStatus('Saisissez d’abord votre destination.', true);
    return;
  }
  $('compareButton').disabled = true;
  $('results').hidden = true;
  setStatus('Lecture de la position de cet appareil…', false);
  try {
    const origin = await getCurrentPosition();
    let destination;
    let scenario = SCENARIOS[activeScenario];
    if (activeScenario === 'outing') {
      setStatus('Recherche de la destination…', false);
      destination = await geocodeDestination($('outingDestination').value.trim());
      scenario = {...scenario, title: $('outingDestination').value.trim(), short: $('outingDestination').value.trim()};
    } else {
      destination = {...scenario.coordinates, address: scenario.address};
    }
    setStatus('', false);
    renderResults(origin, destination, scenario);
  } catch (error) {
    setStatus(error.message || 'Impossible de préparer le trajet. Réessayez.', true);
  } finally {
    $('compareButton').disabled = activeScenario === 'emergency' && !$('emergencyAdvice').checked;
  }
}
async function copyTripDetails() {
  if (!lastResult) return;
  const origin = lastResult.origin.lat.toFixed(6) + ', ' + lastResult.origin.lon.toFixed(6);
  const destination = lastResult.destination.lat.toFixed(6) + ', ' + lastResult.destination.lon.toFixed(6);
  const trip = 'Départ GPS actuel : ' + origin + '\nDestination : ' + lastResult.destination.address + '\nCoordonnées destination : ' + destination;
  try {
    await navigator.clipboard.writeText(trip);
    toast('Départ GPS et destination copiés pour G7.');
  } catch { toast('Copie indisponible. Réessayez depuis un navigateur sécurisé.'); }
}

$('settingsOpen').addEventListener('click', () => { fillForm(); openModal('settingsModal'); });
$('profileEdit').addEventListener('click', () => { fillForm(); openModal('settingsModal'); });
$('privacyOpen').addEventListener('click', () => openModal('privacyModal'));
document.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', closeModals));
document.querySelectorAll('.modal-backdrop').forEach((backdrop) => backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModals(); }));
document.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeModals(); });
$('saveProfile').addEventListener('click', () => {
  const birthDate = $('birthDate').value;
  if (birthDate && birthDate > new Date().toISOString().slice(0, 10)) { toast('La date ne peut pas être dans le futur.'); return; }
  persistProfile({birthDate, heightCm: $('babyHeight').value ? Number($('babyHeight').value) : null, weightKg: $('babyWeight').value ? Number($('babyWeight').value) : null, trustedPhone: $('trustedPhone').value.trim(), uberClientId: $('uberClientId').value.trim()});
  closeModals();
  if (lastResult && !$('results').hidden) renderResults(lastResult.origin, lastResult.destination, lastScenario);
  toast('Profil enregistré sur cet appareil.');
});
$('clearProfile').addEventListener('click', () => {
  if (confirm('Effacer la date, les mesures, le téléphone et l’identifiant Uber enregistrés dans ce navigateur ?')) {
    localStorage.removeItem(STORE);
    localStorage.removeItem(OLD_STORE);
    profile = {birthDate: '', heightCm: null, weightKg: null, trustedPhone: '', uberClientId: ''};
    fillForm();
    renderProfile();
    toast('Données locales effacées.');
  }
});
$('profileImport').addEventListener('change', async (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('format');
    const birthDate = String(data.childBirthDate || data.birthDate || '');
    if (birthDate && !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) throw new Error('date');
    persistProfile({birthDate, heightCm: data.heightCm ? Number(data.heightCm) : null, weightKg: data.weightKg ? Number(data.weightKg) : null, trustedPhone: String(data.trustedPhone || data.emergencyContactPhone || ''),
    uberClientId: String(data.uberClientId || '')});
    fillForm();
    toast('Profil importé sur cet appareil. Adresse ignorée.');
  } catch { toast('Fichier invalide. Utilisez un fichier JSON de profil.'); }
  finally { event.target.value = ''; }
});
document.querySelectorAll('[data-scenario]').forEach((button) => button.addEventListener('click', () => setScenario(button.dataset.scenario)));
$('compareButton').addEventListener('click', compare);
$('emergencyAdvice').addEventListener('change', () => {
  $('compareButton').disabled = !$('emergencyAdvice').checked;
  if ($('emergencyAdvice').checked) setStatus('Suivez exactement la consigne reçue des secours. La comparaison prépare uniquement des itinéraires autonomes.', false);
  else setStatus('');
});
$('optionList').addEventListener('click', (event) => { if (event.target.closest('[data-copy-trip]')) copyTripDetails(); });
$('outingDestination').addEventListener('keydown', (event) => { if (event.key === 'Enter') compare(); });
renderProfile();
$('birthDate').max = new Date().toISOString().slice(0, 10);
$('compareButton').disabled = false;
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
