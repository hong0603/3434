const API_BASE = "https://api.mail.tm";

let token = "";
let currentEmail = "";
let currentPassword = "";
let currentOtp = "";
let refreshTimer = null;

let allMessages = [];
let otpHistoryData = [];

const emailInput =
document.getElementById("emailAddress");

const generateBtn =
document.getElementById("generateBtn");

const refreshBtn =
document.getElementById("refreshBtn");

const copyEmailBtn =
document.getElementById("copyEmailBtn");

const copyOtpBtn =
document.getElementById("copyOtpBtn");

const mailList =
document.getElementById("mailList");

const mailContent =
document.getElementById("mailContent");

const domainLabel =
document.getElementById("domainLabel");

const mailCount =
document.getElementById("mailCount");

const messageCounter =
document.getElementById("messageCounter");

const statEmails =
document.getElementById("statEmails");

const otpCode =
document.getElementById("otpCode");

const otpHistory =
document.getElementById("otpHistory");

const searchInput =
document.getElementById("searchInput");

const languageSelect =
document.getElementById("languageSelect");

const statusText =
document.getElementById("statusText");

const statusDot =
document.querySelector(".status-dot");

function setStatus(
text,
type = "active"
){

if(statusText){
statusText.textContent = text;
}

if(statusDot){

statusDot.classList.remove(
"error"
);

if(type === "error"){
statusDot.classList.add(
"error"
);
}

}

}

function randomString(length){

const chars =
"abcdefghijklmnopqrstuvwxyz0123456789";

let result = "";

for(
let i = 0;
i < length;
i++
){

result += chars[
Math.floor(
Math.random() *
chars.length
)
];

}

return result;

}

async function getDomain(){

const response =
await fetch(
API_BASE +
"/domains"
);

const data =
await response.json();

if(
!data["hydra:member"] ||
!data["hydra:member"].length
){
throw new Error(
"도메인 조회 실패"
);
}

return data[
"hydra:member"
][0].domain;

}

async function createMailbox(){

try{

setStatus(
"Creating..."
);

const domain =
await getDomain();

if(domainLabel){
domainLabel.textContent =
domain;
}

currentEmail =
randomString(10)
+
"@"
+
domain;

currentPassword =
randomString(12);

const createResponse =
await fetch(
API_BASE +
"/accounts",
{
method:"POST",
headers:{
"Content-Type":
"application/json"
},
body:JSON.stringify({
address:
currentEmail,
password:
currentPassword
})
}
);

if(
!createResponse.ok
){
throw new Error(
"계정 생성 실패"
);
}

const tokenResponse =
await fetch(
API_BASE +
"/token",
{
method:"POST",
headers:{
"Content-Type":
"application/json"
},
body:JSON.stringify({
address:
currentEmail,
password:
currentPassword
})
}
);

const tokenData =
await tokenResponse.json();

token =
tokenData.token;

if(emailInput){
emailInput.value =
currentEmail;
}

setStatus(
"Active"
);

await loadMessages();

startAutoRefresh();

}
catch(error){

console.error(error);

setStatus(
"Error",
"error"
);

}

}

async function loadMessages(){

if(!token){
return;
}

try{

const response =
await fetch(
API_BASE +
"/messages",
{
headers:{
Authorization:
"Bearer " +
token
}
}
);

const data =
await response.json();

allMessages =
data[
"hydra:member"
] || [];

if(mailCount){
mailCount.textContent =
allMessages.length;
}

if(messageCounter){
messageCounter.textContent =
allMessages.length;
}

if(statEmails){
statEmails.textContent =
allMessages.length;
}

renderMessages(
allMessages
);

}
catch(error){

console.error(error);

setStatus(
"Error",
"error"
);

}

}
function renderMessages(mails){

if(!mailList){
return;
}

if(!mails.length){

mailList.innerHTML =
`
<div class="empty-state">
No emails yet
</div>
`;

return;

}

mailList.innerHTML = "";

mails.forEach(mail => {

const item =
document.createElement("div");

item.className =
"mail-item";

item.innerHTML =
`
<div class="mail-subject">
${mail.subject || "(No Subject)"}
</div>

<div class="mail-from">
${mail.from?.address || ""}
</div>
`;

item.addEventListener(
"click",
function(){

openMail(
mail.id
);

}
);

mailList.appendChild(
item
);

});

}

async function openMail(id){

try{

const response =
await fetch(
API_BASE +
"/messages/" +
id,
{
headers:{
Authorization:
"Bearer " +
token
}
}
);

const mail =
await response.json();

let content =
"No Content";

if(mail.text){

content =
mail.text;

}
else if(
mail.html &&
mail.html.length
){

content =
mail.html[0];

}
else if(
mail.intro
){

content =
mail.intro;

}

if(mailContent){

mailContent.innerHTML =
`
<h2>
${mail.subject || ""}
</h2>

<hr>

<div>
${content}
</div>
`;

}

detectOTP(
content
);

}
catch(error){

console.error(
error
);

if(mailContent){

mailContent.innerHTML =
"메일을 불러올 수 없습니다.";

}

}

}

function detectOTP(content){

const match =
String(content)
.match(
/\b\d{4,8}\b/
);

if(match){

currentOtp =
match[0];

if(otpCode){

otpCode.textContent =
currentOtp;

}

addOtpHistory(
currentOtp
);

}
else{

if(otpCode){

otpCode.textContent =
"------";

}

}

}

function addOtpHistory(code){

if(
otpHistoryData.includes(
code
)
){
return;
}

otpHistoryData.unshift(
code
);

if(
otpHistoryData.length > 20
){

otpHistoryData =
otpHistoryData.slice(
0,
20
);

}

renderOtpHistory();

}

function renderOtpHistory(){

if(!otpHistory){
return;
}

otpHistory.innerHTML = "";

otpHistoryData.forEach(code => {

const li =
document.createElement(
"li"
);

li.textContent =
code;

otpHistory.appendChild(
li
);

});

}

function startAutoRefresh(){

if(refreshTimer){

clearInterval(
refreshTimer
);

}

refreshTimer =
setInterval(
loadMessages,
10000
);

}

async function copyEmail(){

if(
!currentEmail
){
return;
}

try{

await navigator
.clipboard
.writeText(
currentEmail
);

setStatus(
"Copied"
);

}
catch(error){

console.error(
error
);

}

}

async function copyOtp(){

if(
!currentOtp
){
return;
}

try{

await navigator
.clipboard
.writeText(
currentOtp
);

setStatus(
"OTP Copied"
);

}
catch(error){

console.error(
error
);

}

}

function searchMessages(keyword){

keyword =
keyword
.toLowerCase()
.trim();

if(!keyword){

renderMessages(
allMessages
);

return;

}

const filtered =
allMessages.filter(mail => {

const subject =
(mail.subject || "")
.toLowerCase();

const from =
(
mail.from?.address || ""
)
.toLowerCase();

return (
subject.includes(
keyword
)
||
from.includes(
keyword
)
);

});

renderMessages(
filtered
);

}

const translations = {

ko:{
generate:"새 이메일 생성",
refresh:"새로고침",
search:"메일 검색",
copy:"복사"
},

en:{
generate:"Generate Email",
refresh:"Refresh",
search:"Search Email",
copy:"Copy"
},

ja:{
generate:"メール生成",
refresh:"更新",
search:"メール検索",
copy:"コピー"
},

zh:{
generate:"生成邮箱",
refresh:"刷新",
search:"搜索邮件",
copy:"复制"
}

};

function applyLanguage(lang){

const t =
translations[lang];

if(!t){
return;
}

if(generateBtn){
generateBtn.textContent =
t.generate;
}

if(refreshBtn){
refreshBtn.textContent =
t.refresh;
}

if(copyEmailBtn){
copyEmailBtn.textContent =
t.copy;
}

if(searchInput){
searchInput.placeholder =
t.search;
}

}

if(generateBtn){

generateBtn.addEventListener(
"click",
createMailbox
);

}

if(refreshBtn){

refreshBtn.addEventListener(
"click",
loadMessages
);

}

if(copyEmailBtn){

copyEmailBtn.addEventListener(
"click",
copyEmail
);

}

if(copyOtpBtn){

copyOtpBtn.addEventListener(
"click",
copyOtp
);

}

if(searchInput){

searchInput.addEventListener(
"input",
function(){

searchMessages(
this.value
);

}
);

}

if(languageSelect){

languageSelect.addEventListener(
"change",
function(){

applyLanguage(
this.value
);

}
);

}

window.addEventListener(
"load",
function(){

if(mailContent){

mailContent.innerHTML =
"Select an email";

}

if(otpCode){

otpCode.textContent =
"------";

}

applyLanguage("ko");

setStatus(
"Ready"
);

}
);