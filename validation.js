(function(root){
'use strict';
function normalizePhone(v){if(typeof v!=="string"||!/^\s*(?:\+7|7|8)[0-9 ()-]*\s*$/.test(v))return null;const digits=v.replace(/[^0-9]/g,"");return digits.length===11?"+7"+digits.slice(1):null;}
function normalizeName(v){if(typeof v!=="string"||v.length>80)return null;const n=v.trim().replace(/ +/g," ");return /^[A-Za-zА-Яа-яЁё]+(?: [A-Za-zА-Яа-яЁё]+)*$/.test(n)?n:null;}
root.GSValidation=Object.freeze({normalizePhone,normalizeName});
})(globalThis);
