const axios = require('axios')
const fs = require('fs-extra')
const path = require('path')
const cheerio = require('cheerio')
const {
	spawn
} = require('child_process')
let BodyForm = require('form-data')
let {
	fromBuffer
} = require('file-type')
let fetch = require('node-fetch')

function pinterest(querry) {
	return new Promise(async (resolve, reject) => {
		axios.get('https://id.pinterest.com/search/pins/?autologin=true&q=' + querry, {
			headers: {

			}
		}).then(({
			data
		}) => {
			const $ = cheerio.load(data)
			const result = [];
			const hasil = [];
			$('div > a').get().map(b => {
				const link = $(b).find('img').attr('src')
				result.push(link)
			});
			result.forEach(v => {
				if (v == undefined) return
				hasil.push(v.replace(/236/g, '736'))
			})
			hasil.shift();
			resolve(hasil)
		})
	})
}

function wallpaper(title, page = '1') {
	return new Promise((resolve, reject) => {
		axios.get(`https://www.besthdwallpaper.com/search?CurrentPage=${page}&q=${title}`).then(({
			data
		}) => {
			let $ = cheerio.load(data)
			let hasil = []
			$('div.grid-item').each(function (a, b) {
				hasil.push({
					title: $(b).find('div.info > a > h3').text(),
					type: $(b).find('div.info > a:nth-child(2)').text(),
					source: 'https://www.besthdwallpaper.com/' + $(b).find('div > a:nth-child(3)').attr('href'),
					image: [$(b).find('picture > img').attr('data-src') || $(b).find('picture > img').attr('src'), $(b).find('picture > source:nth-child(1)').attr('srcset'), $(b).find('picture > source:nth-child(2)').attr('srcset')]
				})
			})
			resolve(hasil)
		})
	})
}

function TelegraPh(Path) {
	return new Promise(async (resolve, reject) => {
		if (!fs.existsSync(Path)) return reject(new Error("File not Found"))
		try {
			const form = new BodyForm();
			form.append("file", fs.createReadStream(Path))
			const data = await axios({
				url: "https://telegra.ph/upload",
				method: "POST",
				headers: {
					...form.getHeaders()
				},
				data: form
			})
			return resolve("https://telegra.ph" + data.data[0].src)
		} catch (err) {
			return reject(new Error(String(err)))
		}
	})
}
async function UploadFileUgu(input) {
	return new Promise(async (resolve, reject) => {
		const form = new BodyForm();
		form.append("files[]", fs.createReadStream(input))
		await axios({
			url: "https://uguu.se/upload.php",
			method: "POST",
			headers: {
				"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.212 Safari/537.36",
				...form.getHeaders()
			},
			data: form
		}).then((data) => {
			resolve(data.data.files[0])
		}).catch((err) => reject(err))
	})
}

function webp2mp4File(path) {
	return new Promise((resolve, reject) => {
		const form = new BodyForm()
		form.append('new-image-url', '')
		form.append('new-image', fs.createReadStream(path))
		axios({
			method: 'post',
			url: 'https://s6.ezgif.com/webp-to-mp4',
			data: form,
			headers: {
				'Content-Type': `multipart/form-data; boundary=${form._boundary}`
			}
		}).then(({
			data
		}) => {
			const bodyFormThen = new BodyForm()
			const $ = cheerio.load(data)
			const file = $('input[name="file"]').attr('value')
			bodyFormThen.append('file', file)
			bodyFormThen.append('convert', "Convert WebP to MP4!")
			axios({
				method: 'post',
				url: 'https://ezgif.com/webp-to-mp4/' + file,
				data: bodyFormThen,
				headers: {
					'Content-Type': `multipart/form-data; boundary=${bodyFormThen._boundary}`
				}
			}).then(({
				data
			}) => {
				const $ = cheerio.load(data)
				const result = 'https:' + $('div#output > p.outfile > video > source').attr('src')
				resolve({
					status: true,
					message: "Created By JoyBoySer",
					result: result
				})
			}).catch(reject)
		}).catch(reject)
	})
}

function wikimedia(title) {
	return new Promise((resolve, reject) => {
		axios.get(`https://commons.wikimedia.org/w/index.php?search=${title}&title=Special:MediaSearch&go=Go&type=image`).then((res) => {
			let $ = cheerio.load(res.data)
			let hasil = []
			$('.sdms-search-results__list-wrapper > div > a').each(function (a, b) {
				hasil.push({
					title: $(b).find('img').attr('alt'),
					source: $(b).attr('href'),
					image: $(b).find('img').attr('data-src') || $(b).find('img').attr('src')
				})
			})
			resolve(hasil)
		})
	})
}

function aiovideodl(link) {
	return new Promise((resolve, reject) => {
		axios({
			url: 'https://aiovideodl.ml/',
			method: 'GET',
			headers: {
				"user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",

			}
		}).then((src) => {
			let a = cheerio.load(src.data)
			let token = a('#token').attr('value')
			axios({
				url: 'https://aiovideodl.ml/wp-json/aio-dl/video-data/',
				method: 'POST',
				headers: {
					"user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",

				},
				data: new URLSearchParams(Object.entries({
					'url': link,
					'token': token
				}))
			}).then(({
				data
			}) => {
				resolve(data)
			})
		})
	})
}
function ffmpeg(buffer, args = [], ext = '', ext2 = '') {
	return new Promise(async (resolve, reject) => {
		try {
			let tmp = path.join(__dirname, './', +new Date + '.' + ext)
			let out = tmp + '.' + ext2
			await fs.promises.writeFile(tmp, buffer)
			spawn('ffmpeg', ['-y', '-i', tmp, ...args,
				out
			]).on('error', reject).on('close', async (code) => {
				try {
					await fs.promises.unlink(tmp)
					if (code !== 0) return reject(code)
					resolve(await fs.promises.readFile(out))
					await fs.promises.unlink(out)
				} catch (e) {
					reject(e)
				}
			})
		} catch (e) {
			reject(e)
		}
	})
}
/**	
 * Convert Audio to Playable WhatsApp Audio	
 * @param {Buffer} buffer Audio Buffer	
 * @param {String} ext File Extension 	
 */
function toAudio(buffer, ext) {
	return ffmpeg(buffer, ['-vn', '-ac', '2', '-b:a', '128k', '-ar', '44100', '-f', 'mp3'], ext, 'mp3')
}
/**	
 * Convert Audio to Playable WhatsApp PTT	
 * @param {Buffer} buffer Audio Buffer	
 * @param {String} ext File Extension 	
 */
function toPTT(buffer, ext) {
	return ffmpeg(buffer, ['-vn', '-c:a', 'libopus', '-b:a', '128k', '-vbr', 'on', '-compression_level', '10'], ext, 'opus')
}
/**	
 * Convert Audio to Playable WhatsApp Video	
 * @param {Buffer} buffer Video Buffer	
 * @param {String} ext File Extension 	
 */
function toVideo(buffer, ext) {
	return ffmpeg(buffer, ['-c:v', 'libx264', '-c:a', 'aac', '-ab', '128k', '-ar', '44100', '-crf', '32', '-preset', 'slow'], ext, 'mp4')
}

const Config = require('../config');
if (fs.existsSync('./Themes/' + Config.LANG + '.json')) {
	//log(pint('Loading ' + Config.LANG + ' language...', '.'));	
	var json = JSON.parse(fs.readFileSync('./Themes/' + Config.LANG + '.json'));
} else {
	var json = JSON.parse(fs.readFileSync('./Themes/SHADOW.json'));
}
function ffancy(teks) {
	return new Promise((resolve, reject) => {
		axios.get('http://qaz.wtf/u/convert.cgi?text=' + teks)
			.then(({ data }) => {
				let $ = cheerio.load(data)
				let hasil = []
				$('table > tbody > tr').each(function (a, b) {
					hasil.push({ name: $(b).find('td:nth-child(1) > span').text(), result: $(b).find('td:nth-child(2)').text().trim() })
				})
				resolve(hasil)
			})
	})
}

async function fancy(teks, num) {
	try {
		let huhh = await ffancy(teks)
		return huhh[num].result
	} catch (e) {
		console.log(e)
	}
}
async function randomfancy(teks, num) {
	try {
		let huhh = await ffancy(teks)
		return huhh[num].result
	} catch (e) {
		console.log(e)
	}
}
function getString(file) {
	return json['STRINGS'][file];
}
function tlang() {
	let LangG = getString("global");
	return LangG
}
function botpic() {
	return new Promise((resolve, reject) => {
		let LangG = getString("global");
		let todlink = [`${LangG.pic1}`, `${LangG.pic2}`, `${LangG.pic3}`, `${LangG.pic4}`, `${LangG.pic5}`, `${LangG.pic6}`
		];
		const picsecktorh = todlink[Math.floor(Math.random() * todlink.length)];
		resolve(picsecktorh)
	})
}
async function checkcard(id) {
	let cdata = await axios.get(`https://db.ygoprodeck.com/api/v7/cardinfo.php?id=${id}`)
	return cdata.data.data[0]

}
async function claim(id, user) {
	let cdata = await axios.get(`https://db.ygoprodeck.com/api/v7/cardinfo.php?id=${id}`)
	let data = cdata.data.data[0]
	const { card } = require('.')
	await new card({
		user: user,
		id: data.id,
		name: data.name,
		desc: data.desc,
		atk: data.atk,
		def: data.def,
		race: data.race,
		image: data.card_images[0].image_url,
		price: data.card_prices[0].amazon_price * 1000,
	}).save()
	return cdata.data.data[0]

}
async function collection(h) {
	const { card } = require('.')
	let getGroups = await card.find().where('user').in(h)
	return getGroups
}
async function install(h) {
	let huh = require('fs')
	let AxiosData = await axios.get(h)
	let data = AxiosData.data
	let fname = await huh.writeFileSync(__dirname + '/../commands/System/1.js', data, "utf8")
	console.log('fname ' + fname)
	const command = require(__dirname + '/../commands/System/1.js', data, "utf8");
	console.log('command ' + command.name)
	const { plugindb } = require('.')
	//let idd = await plugindb.countDocuments()		
	await new plugindb({
		id: command.name,
		url: h
	}).save()
	fs.unlinkSync(fname)
	return command.name
}
async function remove(h) {
	var jj;
	try {
		const { plugindb } = require('.')
		await plugindb.findOneAndDelete({
			id: h
		})
		jj = `Plugin ${h} deleted locally.`
	} catch {
		jj = 'No such plugins installed.'
	}
	return jj
}
async function allnotes() {
	const { notes } = require('.')
	let leadtext = ` `
	let check = await notes.find({})
	for (let i = 0; i < check.length; i++) {
		let gudbmro = i
		leadtext += `${gudbmro + 1} *ID:-* ${check[i].id}\n*Note:-* ${check[i].note}\n\n`

	}
	return leadtext
}
async function plugins() {
	const { plugindb } = require('.')
	let check = await plugindb.find({})
	let h = ' '
	for (let i = 0; i < check.length; i++) {
		let duh = check[i].url
		let gudbmro = i
		h += `*${gudbmro + 1}:-* ${check[i].id} \n*URL:* ${check[i].url}\n\n`
	}
	return h
}
async function addnote(text) {
	const { notes } = require('.')
	return new notes({note:text}).save()
}
async function delallnote() {
	const { notes } = require('.')
	await notes.collection.drop();
	return
}
async function delnote(id) {
	const { notes } = require('.')
	await notes.deleteOne({
		id: id
	})
	return
}
async function divorce(id) {
	const { haigu } = require('.')
	let idd = await haigu.findOne({ id: id })
	await haigu.deleteOne({
		id: idd
	})
}

async function checkmarried(id) {
	const { Character } = require('mailist')
	const { haigu } = require('.')
	let idd = await haigu.findOne({ id: id })
	let gg = idd.haig
	//  console.log(gg)	
	const client = new Character();
	const chara = await client.character(gg).catch((err) => {
		data2 = 'No haigusha for uh'
		return data2
	});
	let texty = "";
	texty += `*🏮Name:* ${chara.data.characters.results[0].name.full}*\n`;
	texty += `*🌐Source:* ${chara.data.characters.results[0].media.edges[0].node.title.userPreferred}*\n\n`;
	texty += `*📶URL:* ${chara.data.characters.results[0].siteUrl}*\n\n`;
	//         texty += `*📑Description:* ${chara.data.characters.results[0].description}\n`;	
	const { data: char } = (
		await axios.get(`https://api.jikan.moe/v4/characters?q=${chara.data.characters.results[0].name.full}`)
	).data;
	const { data: anime } = (
		await axios.get(`https://api.jikan.moe/v4/characters/${char[0].mal_id}/anime`)
	).data;
	const { data: voice } = (
		await axios.get(`https://api.jikan.moe/v4/characters/${char[0].mal_id}/voices`)
	).data;
	let data2 =
		`*🏮Name:* ${char[0].name}\n*🎗About:* ${char[0].about
		}\n*🔍MAL_ID:* ${char[0].mal_id}\n🔗 *URL:*  ${chara.data.characters.results[0].siteUrl}\n`;
	return data2
}
async function marry(id, text) {
	const { haigu } = require('.')
	await new haigu({
		id: id,
		haig: text
	}).save()
}
async function isAdmin(Void, jid, sender) {
	const groupMetadata = citel.isGroup ? await Void.groupMetadata(jid).catch((e) => { }) : "";
	const participants = citel.isGroup ? await groupMetadata.participants : "";
	const groupAdminss = (participants) => {
		admins = []
		for (let i of participants) {
			i.admin === "admin" || i.admin === "superadmin" ? admins.push(i.id) : ''
		}
		return admins
	}
	const groupAdmins = citel.isGroup ? await groupAdminss(participants) : ''
	const isAdmins = citel.isGroup ? groupAdmins.includes(sender) : false;
	return isAdmins
}

async function isBotAdmin(Void, jid, sender) {
	const groupMetadata = citel.isGroup ? await Void.groupMetadata(citel.chat).catch((e) => { }) : "";
	const participants = citel.isGroup ? await groupMetadata.participants : "";
	const groupAdminss = (participants) => {
		admins = []
		for (let i of participants) {
			i.admin === "admin" || i.admin === "superadmin" ? admins.push(i.id) : ''
		}
		return admins
	}
	const groupAdmins = citel.isGroup ? await groupAdminss(participants) : ''
	const botNumber = await Void.decodeJid(Void.user.id)
	const isBotAdmins = citel.isGroup ? groupAdmins.includes(botNumber) : false;
	return isBotAdmins
}

async function syncgit() {
	const simpleGit = require('simple-git')
	const git = simpleGit();
	await git.fetch();
	var commits = await git.log(['main' + '..origin/' + 'main']);
	return commits

}
async function sync() {
	const simpleGit = require('simple-git')
	const git = simpleGit();
	await git.fetch();
	var commits = await git.log(['main' + '..origin/' + 'main']);
	const { prefix } = require('../config');
	var availupdate = '*𝐔𝐩𝐝𝐚𝐭𝐞 𝐀𝐚𝐢𝐥𝐚𝐛𝐥𝐞* \n\n';
	commits['all'].map(
		(commit) => {
			availupdate += '● [' + commit.date.substring(0, 10) + ']: ' + commit.message + '\n- By:' + commit.author_name + '\n'
		});
	return availupdate

}
function iginfo(username) {
	return new Promise((resolve, reject) => {
		axios.get('https://www.instagram.com/' + username + '/?__a=1', {
			method: 'GET',
			headers: {
				"user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.114 Safari/537.36",

			}
		})
			.then(async data => {
				const user = data.graphql.user
				let result = {
					message: 'JoyBoySer.',
					id: user.id,
					biography: user.biography,
					followers: user.edge_followed_by.count,
					following: user.edge_follow.count,
					fullName: user.full_name,
					highlightCount: user.highlight_reel_count,
					isBusinessAccount: user.is_business_account,
					isRecentUser: user.is_joined_recently,
					accountCategory: user.business_category_name,
					linkedFacebookPage: user.connected_fb_page,
					isPrivate: user.is_private,
					isVerified: user.is_verified,
					profilePicHD: user.profile_pic_url_hd,
					username: user.username,
					postsCount: user.edge_owner_to_timeline_media.count
				}
				resolve(result)
			})
			.catch(reject)
	})
}
function adultvid() {
	return new Promise((resolve, reject) => {
		axios.get('https://tikporntok.com/?random=1')
			.then((res) => {
				const $ = cheerio.load(res.data)
				const hasil = {}
				hasil.title = $('article > h1').text()
				hasil.source = $('article > div.video-wrapper.vxplayer').attr('data-post') || 'Web Not Response'
				hasil.thumb = $('article > div.video-wrapper.vxplayer > div.vx_el').attr('data-poster') || 'https://4.bp.blogspot.com/-hyMqjmQQq4o/W6al-Rk4IpI/AAAAAAAADJ4/m-lVBA_GC9Q5d4BIQg8ZO3fYmQQC3LqSACLcBGAs/s1600/404_not_found.png'
				hasil.desc = $('article > div.intro').text()
				hasil.upload = $('article > div.single-pre-meta.ws.clearfix > time').text()
				hasil.like = $('article > div.single-pre-meta.ws.clearfix > div > span:nth-child(1) > span').text()
				hasil.dislike = $('article > div.single-pre-meta.ws.clearfix > div > span:nth-child(2) > span').text()
				hasil.favorite = $('article > div.single-pre-meta.ws.clearfix > div > span:nth-child(3) > span').text()
				hasil.views = $('article > div.single-pre-meta.ws.clearfix > div > span:nth-child(4) > span').text()
				hasil.tags = $('article > div.post-tags').text()
				hasil.video = $('article > div.video-wrapper.vxplayer > div.vx_el').attr('src') || $('article > div.video-wrapper.vxplayer > div.vx_el').attr('data-src') || 'https://4.bp.blogspot.com/-hyMqjmQQq4o/W6al-Rk4IpI/AAAAAAAADJ4/m-lVBA_GC9Q5d4BIQg8ZO3fYmQQC3LqSACLcBGAs/s1600/404_not_found.png'
				resolve(hasil)
			})
	})
}

function hentai() {
	return new Promise((resolve, reject) => {
		const page = Math.floor(Math.random() * 1153)
		axios.get('https://sfmcompile.club/page/' + page)
			.then((data) => {
				const $ = cheerio.load(data.data)
				const hasil = []
				$('#primary > div > div > ul > li > article').each(function (a, b) {
					hasil.push({
						title: $(b).find('header > h2').text(),
						link: $(b).find('header > h2 > a').attr('href'),
						category: $(b).find('header > div.entry-before-title > span > span').text().replace('in ', ''),
						share_count: $(b).find('header > div.entry-after-title > p > span.entry-shares').text(),
						views_count: $(b).find('header > div.entry-after-title > p > span.entry-views').text(),
						type: $(b).find('source').attr('type') || 'image/jpeg',
						video_1: $(b).find('source').attr('src') || $(b).find('img').attr('data-src'),
						video_2: $(b).find('video > a').attr('href') || ''
					})
				})
				resolve(hasil)
			})
	})
}
async function Insta(match) {
	const result = []
	const form = {
		url: match,
		submit: '',
	}
	const { data } = await axios(`https://downloadgram.org/`, {
		method: 'POST',
		data: form
	})
	const $ = cheerio.load(data)
	$('#downloadhere > a').each(function (a, b) {
		const url = $(b).attr('href')
		if (url) result.push(url)
	})
	return result
}
async function ttdl(Url) {
	return new Promise(async (resolve, reject) => {
		await axios.request({
			url: "https://ttdownloader.com/",
			method: "GET",
			headers: {
				"accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9",
				"accept-language": "en-US,en;q=0.9,id;q=0.8",
				"user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_13_6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/67.0.3396.99 Safari/537.36",

			}
		}).then(respon => {
			const $ = cheerio.load(respon.data)
			const token = $('#token').attr('value')
			axios({
				url: "https://ttdownloader.com/req/",
				method: "POST",
				data: new URLSearchParams(Object.entries({ url: Url, format: "", token: token })),
				headers: {
					"accept": "*/*",
					"accept-language": "en-US,en;q=0.9,id;q=0.8",
					"content-type": "application/x-www-form-urlencoded; charset=UTF-8",
					"user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_13_6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/67.0.3396.99 Safari/537.36",

				}
			}).then(res => {
				const ch = cheerio.load(res.data)
				const result = {
					status: res.status,
					result: {
						nowatermark: ch('#results-list > div:nth-child(2)').find('div.download > a').attr('href'),
						watermark: ch('#results-list > div:nth-child(3)').find('div.download > a').attr('href'),
						audio: ch('#results-list > div:nth-child(4)').find(' div.download > a').attr('href')
					}
				}
				resolve(result)
			}).catch(reject)
		}).catch(reject)
	})
}
async function fbdl(Link) {
	const hasil = []
	const Form = {
		url: Link,
		submit: ""
	}
	await axios(`https://www.getfvid.com/`, {
		method: "POST",
		data: new URLSearchParams(Object.entries(Form)),
		headers: {
			"accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.9",
			"accept-language": "en-US,en;q=0.9,id;q=0.8",
			"cache-control": "max-age=0",
			"content-type": "application/x-www-form-urlencoded",
			"sec-ch-ua": "\" Not A;Brand\";v=\"99\", \"Chromium\";v=\"90\", \"Google Chrome\";v=\"90\"",

		},
	}).then(respon => {
		const $ = cheerio.load(respon.data)
		const url = $('#download').attr('value')
		axios({
			url: "https://www.getfvid.com/downloader",
			method: "POST",
			data: new URLSearchParams(Object.entries({ url: Url, format: "", token: token })),
			headers: {
				"accept": "*/*",
				"accept-language": "en-US,en;q=0.9,id;q=0.8",
				"content-type": "application/x-www-form-urlencoded; charset=UTF-8",
				"user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_13_6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/67.0.3396.99 Safari/537.36",

			},

		}).then(respon => {
			const ch = cheerio.load(respon.data)
			let HD = ch('HD').text().trim()
			let Normal = ch('Normal').text().trim()
			let Audio = ch('Audio').text().trim()
			const result = {
				status: true,
				result: {
					link_hd: HD,
					audio: Audio,
					normal: Normal
				}
			}
			hasil.push(result)
		})
	})
	return hasil[0]
}
function Igstory(username) {
	return new Promise(async (resolve, reject) => {
		axios.request({
			url: 'https://www.instagramsave.com/instagram-story-downloader.php',
			method: 'GET',
			headers: {
				"user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",

			}
		})
			.then(({ data }) => {
				const $ = cheerio.load(data)
				const token = $('#token').attr('value')
				let config = {
					headers: {
						'content-type': 'application/x-www-form-urlencoded; charset=UTF-8',
						"sec-ch-ua": '" Not;A Brand";v="99", "Google Chrome";v="91", "Chromium";v="91"',

						"user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
					},
					data: {
						'url': 'https://www.instagram.com/' + username,
						'action': 'story',
						'token': token
					}
				}
				axios.post('https://www.instagramsave.com/system/action.php', qs.stringify(config.data), { headers: config.headers })
					.then(({ data }) => {
						resolve(data.medias)
					})
			})
			.catch(reject)
	})
}
module.exports = {
	Insta,
	Igstory,
	ttdl,
	fbdl,
	pinterest,
	iginfo,
	adultvid,
	hentai,
	delallnote,
	marry,
	checkmarried,
	divorce,
	addnote,
	claim,
	install,
	allnotes,
	remove,
	plugins,
	tlang,
	collection,
	checkcard,
	botpic,
	language: json,
	getString: getString,
	wallpaper,
	delnote,
	wikimedia,
	aiovideodl,
	toAudio,
	toPTT,
	toVideo,
	sync,
	syncgit,
	ffmpeg,
	TelegraPh,
	UploadFileUgu,
	webp2mp4File,
	fancy,
	randomfancy
}	

