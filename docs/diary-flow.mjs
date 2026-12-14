// Una sola pregunta pendiente, sin vencimiento ni acumulación.
export const DIARY_CYCLE=2;
export const DIARY_BANK='turnosV2';
const mexicoDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City'});
export const diaryDay=(date=new Date())=>mexicoDate.format(date);
export function canAdvance(control,marcos,fany,now=new Date()){
 return control?.ciclo===DIARY_CYCLE&&marcos===true&&fany===true&&!!control.abierta&&diaryDay(control.abierta.toDate())<diaryDay(now);
}
export function nextDiaryNumbers(old){
 // El número interno de recompensa nunca retrocede; el ordinal visible sí empieza en 1 al migrar.
 return {numero:(old?.numero??0)+1,orden:old?.ciclo===DIARY_CYCLE?old.orden+1:1};
}
