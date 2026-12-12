/* Missioni del laboratorio di astronomia, una lista per modulo. Le usa laboratorio.html: ogni modulo dà la verifica
   (verifica: { id: funzione }) e il laboratorio le salva nella memoria del libro (libroAstro.v1, lezioni[n].lab).
   Solo testi: nessun dato nuovo. */
window.MISSIONI_LAB = {
  moto: { lezione: 1, lista: [
    { id: 'scie', testo: 'Accendi una scia di almeno 4 ore e guarda verso il polo elevato' },
    { id: 'circum', testo: 'Scegli una stella circumpolare sempre visibile' },
    { id: 'cambia', testo: 'Fai diventare circumpolare una stella che sorge e tramonta, cambiando solo la latitudine' },
    { id: 'retta', testo: 'All\'equatore (sfera retta) guarda le stelle sorgere a Est' },
    { id: 'parallela', testo: 'Al polo (sfera parallela) guarda le stelle girare parallele all\'orizzonte' },
  ] },
  coordinate: { lezione: 3, lista: [
    { id: 'tre', testo: 'Guarda lo stesso astro nei tre sistemi di coordinate' },
    { id: 'annota', testo: 'Annota le coordinate di un astro' },
    { id: 'sposta', testo: 'Sposta la nave di almeno 10° e annotale di nuovo' },
    { id: 'ovest', testo: 'Scegli un astro visibile a W del meridiano (P = t)' },
  ] },
  sole: { lezione: 4, lista: [
    { id: 'zenit', testo: 'All\'equatore, trova un giorno in cui il Sole a mezzogiorno è allo zenit' },
    { id: 'solstizio', testo: 'A Procida, guarda il Sole a mezzogiorno nel giorno in cui sale più in alto' },
    { id: 'mezzanotte', testo: 'Oltre il Circolo polare, fai vedere il Sole a mezzanotte' },
    { id: 'sorge', testo: 'Guarda il Sole proprio mentre sorge' },
  ] },
  tempo: { lezione: 5, lista: [
    { id: 'mezzodi', testo: 'Porta il Sole sul meridiano della nave: è il suo mezzogiorno vero' },
    { id: 'cronometro', testo: 'Metti il cronometro sulle 12:00 e guarda dove è mezzogiorno vero' },
    { id: 'data', testo: 'Porta la nave oltre il meridiano dei 180° e guarda la data del fuso' },
    { id: 'fuso', testo: 'Trova un meridiano dove tempo fuso e tempo medio locale coincidono (non Greenwich)' },
  ] },
  luna: { lezione: 6, lista: [
    { id: 'fasi', testo: 'Porta la Luna al novilunio e al plenilunio' },
    { id: 'opposizione', testo: 'Al plenilunio, guarda la Luna sorgere mentre il Sole tramonta' },
    { id: 'quadratura', testo: 'Porta la Luna a un quarto: che maree ci sono?' },
    { id: 'giorno', testo: 'Trova e guarda la Luna in pieno giorno' },
  ] },
  sestante: { lezione: 8, lista: [
    { id: 'misura', testo: 'Posa una stella sull\'orizzonte (entro 1′) e annota la lettura' },
    { id: 'scaletta', testo: 'Correggi la lettura: hᵥ entro 1,5′ dall\'altezza vera' },
    { id: 'albero', testo: 'Sali sull\'albero (occhio a 35 m) e misura di nuovo' },
    { id: 'indice', testo: 'Accendi l\'errore d\'indice e misuralo entro 0,2′' },
  ] },
  meridiana: { lezione: 10, lista: [
    { id: 'culmine', testo: 'Fermati quando il Sole è al punto più alto: il passaggio in meridiano' },
    { id: 'segni', testo: 'Segna almeno 5 altezze, prima e dopo il culmine' },
    { id: 'nord', testo: 'Trova un posto dove, al passaggio in meridiano, il Sole è a Nord' },
    { id: 'mistero', testo: 'Nel posto misterioso trova la latitudine entro 3′' },
  ] },
  rette: { lezione: 12, lista: [
    { id: 'retta', testo: 'Osserva una stella e traccia la sua retta d\'altezza' },
    { id: 'segni', testo: 'Traccia una retta con Δh positivo e una con Δh negativo' },
    { id: 'fix', testo: 'Con due rette incrociate a più di 45° trova il FIX entro 1 miglio' },
    { id: 'tre', testo: 'Con tre stelle sparse su tutto l\'orizzonte trova il FIX entro 1 miglio' },
  ] },
  bussola: { lezione: 14, lista: [
    { id: 'bussola', testo: 'Abbassa lo sguardo sulla bussola nella sospensione cardanica' },
    { id: 'esempio', testo: 'Esempio del libro: rileva il Sole con il lembo superiore sull\'orizzonte' },
    { id: 'es5', testo: 'Esercizio 5: un\'altra nave, un\'altra prora. Rileva il Sole al sorgere' },
    { id: 'es6', testo: 'Esercizio 6: fai lo stesso al tramonto' },
  ] },
  longitudine: { lezione: 15, lista: [
    { id: 'misura', testo: 'Con il cronometro esatto, segna il passaggio del Sole entro 30 s e trova la longitudine' },
    { id: 'grado', testo: 'Sbaglia l\'orologio di 4 minuti: di quanto sbagli la longitudine?' },
    { id: 'premio', testo: 'Porta l\'errore a 2 minuti, il limite del premio del Board of Longitude' },
    { id: 'harrison', testo: 'Ora l\'errore del quarto orologio di Harrison: 5 secondi' },
  ] },
};
