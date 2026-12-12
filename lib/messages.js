/**
 * Messages renvoyés au navigateur par les API.
 * Français par défaut ; anglais si le client envoie lang: 'en' (corps JSON ou ?lang=en).
 * Les chaînes FR sont celles qui étaient codées en dur dans les routes : ne pas les changer.
 */
const MESSAGES = {
  fr: {
    invalidEmail: 'Indiquez une adresse e-mail valide.',
    invalidEmailAccess: 'Indiquez une adresse e-mail valide pour recevoir vos accès.',
    passwordTooShort: 'Le mot de passe doit faire au moins 8 caractères.',
    currentPasswordWrong: 'Mot de passe actuel incorrect.',
    passwordSame: "Choisissez un mot de passe différent de l'actuel.",
    passwordChangeFailed: 'Changement de mot de passe impossible pour le moment.',
    accountExists: 'Un compte existe déjà avec cette adresse. Connectez-vous.',
    signupFailed: 'Inscription impossible pour le moment. Réessayez dans un instant.',
    loginFailed: 'Connexion impossible pour le moment. Réessayez dans un instant.',
    invalidCredentials: 'E-mail ou mot de passe incorrect.',
    tooManyAttempts: "Trop d'essais. Réessayez dans un quart d'heure.",
    internalError: 'Erreur interne. Réessayez dans un instant.',
    orderUnknown: 'Commande inconnue.',
    paymentMismatch: 'Un paiement a été trouvé mais le montant ou le destinataire ne correspond pas.',
    verificationFailed: 'Vérification impossible pour le moment.',
    emptyMessage: 'Votre message est vide.',
    accountLoginRequired: 'Connectez-vous pour voir votre compte.',
    accountUnavailable: 'Compte indisponible pour le moment.',
    invalidAmount: 'Montant invalide.',
    minDeposit: (v) => `Le dépôt minimum est de ${v} $.`,
    maxDeposit: (v) => `Le dépôt maximum est de ${v} $.`,
    minCardDeposit: (v) => `Le dépôt par carte minimum est de ${v} $.`,
    cardUnavailable: "Le paiement par carte n'est pas encore configuré (STRIPE_SECRET_KEY manquant).",
    invalidDuration: 'Durée invalide.',
    solRateFailed: 'Impossible de récupérer le cours du SOL. Réessayez ou payez en USDC.',
    solRateUnavailable: 'Cours du SOL indisponible. Réessayez ou payez en USDC.',
    recipientMissing: "Le paiement n'est pas encore configuré (SOLANA_RECIPIENT manquant).",
    recipientInvalid: 'Adresse SOLANA_RECIPIENT invalide.',
    orderSecretMissing: 'ORDER_SECRET manquant ou trop court (32 caractères minimum).',
  },
  en: {
    invalidEmail: 'Please enter a valid email address.',
    invalidEmailAccess: 'Please enter a valid email address so we can send your access details.',
    passwordTooShort: 'Your password must be at least 8 characters long.',
    currentPasswordWrong: 'Current password is incorrect.',
    passwordSame: 'Choose a password different from the current one.',
    passwordChangeFailed: 'Could not change your password right now.',
    accountExists: 'An account already exists with this address. Please log in.',
    signupFailed: 'Could not create your account right now. Please try again in a moment.',
    loginFailed: 'Could not log you in right now. Please try again in a moment.',
    invalidCredentials: 'Incorrect email or password.',
    tooManyAttempts: 'Too many attempts. Please try again in fifteen minutes.',
    internalError: 'Internal error. Please try again in a moment.',
    orderUnknown: 'Unknown order.',
    paymentMismatch: 'A payment was found but the amount or recipient does not match.',
    verificationFailed: 'Verification is unavailable right now.',
    emptyMessage: 'Your message is empty.',
    accountLoginRequired: 'Please log in to see your account.',
    accountUnavailable: 'Your account is unavailable right now.',
    invalidAmount: 'Invalid amount.',
    minDeposit: (v) => `The minimum deposit is $${v}.`,
    maxDeposit: (v) => `The maximum deposit is $${v}.`,
    minCardDeposit: (v) => `The minimum card deposit is $${v}.`,
    cardUnavailable: 'Card payment is not set up yet (STRIPE_SECRET_KEY is missing).',
    invalidDuration: 'Invalid duration.',
    solRateFailed: 'Could not fetch the SOL price. Please try again or pay with USDC.',
    solRateUnavailable: 'SOL price unavailable. Please try again or pay with USDC.',
    recipientMissing: 'Payments are not set up yet (SOLANA_RECIPIENT is missing).',
    recipientInvalid: 'Invalid SOLANA_RECIPIENT address.',
    orderSecretMissing: 'ORDER_SECRET is missing or too short (32 characters minimum).',
  },
};

export function langOf(v) {
  return v === 'en' ? 'en' : 'fr';
}

export function m(lang, key, ...args) {
  const v = MESSAGES[langOf(lang)][key];
  return typeof v === 'function' ? v(...args) : v;
}
