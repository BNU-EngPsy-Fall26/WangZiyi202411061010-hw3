function showPrivacy(){const d=document.getElementById('privacyDialog');if(d&&!d.open)d.showModal();}
function ensurePrivacy(){try{if(sessionStorage.getItem('cogspace-privacy')==='1')return true;}catch(e){}if(window.privacyAccepted)return true;showPrivacy();return false;}
const privacyButton=document.getElementById('privacyLink');if(privacyButton)privacyButton.onclick=showPrivacy;
const privacyAccept=document.getElementById('privacyAccept');if(privacyAccept)privacyAccept.onclick=()=>{window.privacyAccepted=true;try{sessionStorage.setItem('cogspace-privacy','1')}catch(e){}document.getElementById('privacyDialog').close();};
