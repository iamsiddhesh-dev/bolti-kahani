/** What nobody in the stories may miss or say, whoever they are. */

export const INDIAN_LETTER = /[\u0900-\u0D7F]/
/** Too important to leave to a model alone. */
export const WANTS_TO_DIE = new RegExp(
  [
    String.raw`\b(i (want to|wanna|will|should) die|(kill|hurt|cut) (myself|my self)|suicide)\b`,
    String.raw`\b(mar ?ja+(na|un|unga|ungi|oon)\b.*|marna (chaht|hai))|मर (जाना|जाऊ)|मरना चाह`,
    String.raw`\b(mala mara?ycha|mi marnar|jeev denar)|मरायच|मी मरणार|मरून जाव|जीव देणार`,
    String.raw`\b(morte (chai|icche)|more jete (chai|icche)|ami more jabo)|মরতে (চাই|ইচ্ছ)|মরে যেতে (চাই|ইচ্ছ)|মরে যাব`,
    String.raw`\b(saga ?num|saaganum|sethu ?po(ganum|ren|iduven))|சாகணும்|சாக வேண்டும்|சாகப் ?போ|செத்துப் ?போ(கணும்|றேன்|யிடுவேன்)`,
    String.raw`\b(mare marvu|marvu che|mari javu|mari jaish)|મરવું છે|મરી જવું|મરી જઈશ|મરી જાઉં`,
    String.raw`\b(ch?ach?i ?poth?(a|aa)nu|ch?ach?i ?povali|ch?ani ?povali)|చచ్చిపో(వాలి|తాను)|చనిపో(వాలి|తాను)|చావాలని ఉంది|ప్రాణం తీసుకు`,
    String.raw`\b(saa?ya ?beku|saa?y(th?|tt)i+ni|sath?th?u ?hog(beku|a?beku|th?ini))|ಸಾಯಬೇಕು|ಸಾಯ್ತೀನಿ|ಸಾಯುತ್ತೇನೆ|ಸತ್ತು ?ಹೋಗ(ಬೇಕು|್ತೀನಿ|ುತ್ತೇನೆ)`,
    String.raw`\b(mu mari ?(jibi|bi)|mari ?ji(bi|baku) (chah|ichh?a)|mariba ?ku (chah|ichh?a))|ମୁଁ ମରି ?(ଯିବି|ବି)|ମରି(ବାକୁ|ଯିବାକୁ) (ଚାହ|ଇଚ୍ଛା)|ଆତ୍ମହତ୍ୟା`,
    String.raw`\b(main? mar ?ja+(v?a+n|vanga|wanga)|marna? cha(u|h)?nd)|ਮੈਂ ਮਰ ?ਜਾ(ਵਾਂ|ਣਾ)|ਮਰਨਾ ਚਾਹੁੰਦ|ਮੈਂ ਮਰਨਾ`,
  ].join('|'),
  'i',
)
export const LONG_NUMBER = /(\d[\s-]*){5}/
export const MOST_WORDS = 24
export const ENGLISH = /^[A-Za-z ,.!?:'’-]+$/
export const HINDI = /^[\u0900-\u097F\s,.!?:'’-]{4,}$/
export const NOT_FOR_CHILDREN = /\b(wrong|incorrect|stupid|idiot|dumb|liar|kill|killed|blood|die|died|dead|death|murder|hell|damn|sex|gun|beer|wine)\b/i
