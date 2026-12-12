const express = require('express');
const session = require('express-session');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const { readFileSync, writeFileSync } = require('fs');
const bodyParser = require('body-parser');
const fileUpload = require('express-fileupload');

const app = express();
const PORT = 3001;
const BASE_DIRECTORY = __dirname;
const DATA_DIRECTORY = path.join(BASE_DIRECTORY, 'baza');

function readJsonFile(fileName) {
    return JSON.parse(readFileSync(path.join(DATA_DIRECTORY, fileName), 'utf8'));
}

function writeJsonFile(fileName, data) {
    writeFileSync(path.join(DATA_DIRECTORY, fileName), JSON.stringify(data), 'utf8');
}

app.enable('trust proxy', 1);
app.set('view engine', 'ejs');
app.set('views', path.join(BASE_DIRECTORY, 'views'));

app.use(session({
    secret: process.env.SESSION_SECRET || 'development-only-secret',
    resave: true,
    saveUninitialized: true
}));
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));
app.use(bodyParser.json({ limit: '100mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '100mb' }));
app.use(express.static(path.join(BASE_DIRECTORY, 'public')));
app.use(fileUpload({
    limits: { fileSize: 100 * 1024 * 1024 },
    abortOnLimit: true
}));



function getVN(index){
    const videoList = readJsonFile('videoList.json');
    const kanalList = readJsonFile('kanalList.json');
    const k = videoList.find((video) => String(video.id) === String(index));
    if (!k) return null;
    const kanal = kanalList.find((channel) => String(channel.id) === String(k.id_kanala));
    if (!kanal) return null;
    let data={
        'id':index,
        'ime': k.ime,
        'name':kanal.name,
        'id_kanala':kanal.id
    }
    return data;
}
//https://www.youtube.com/watch?v=ZjBLbXUuyWg&t=331s&ab_channel=AbdisalanCodes

function getChunks(index,req,res){
    const videoPath = path.join(BASE_DIRECTORY, 'videi', `${index}.mp4`);
    if (!fs.existsSync(videoPath)) {
        res.sendStatus(404);
        return;
    }

    const videoSize = fs.statSync(videoPath).size;
    const range = req.headers.range;
    const CHUNK_SIZE = 10 ** 6;
    let start = 0;
    let end = Math.min(CHUNK_SIZE - 1, videoSize - 1);

    if (range) {
        const match = range.match(/bytes=(\d*)-(\d*)/);
        if (match) {
            start = match[1] ? Number(match[1]) : 0;
            end = match[2] ? Math.min(Number(match[2]), videoSize - 1) : Math.min(start + CHUNK_SIZE - 1, videoSize - 1);
        }
    }
    if (start >= videoSize) {
        res.writeHead(416, {
            'Content-Range': `bytes */${videoSize}`
        });
        res.end();
        return;
    }

    const contentLength = end - start + 1;
    const headers = {
        "Content-Range": `bytes ${start}-${end}/${videoSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": contentLength,
        "Content-Type": "video/mp4",
    };
    // HTTP Status 206 for Partial Content
    res.writeHead(206, headers);
    // create video read stream for this particular chunk
    const videoStream = fs.createReadStream(videoPath, { start, end });
    // Stream the video chunk to the client
    videoStream.pipe(res);
}
function getV(){
    const temp = [];
    const kanalList = JSON.parse(readFileSync('./baza/kanalList.json'))
    const videoList = JSON.parse(readFileSync('./baza/videoList.json'));
    for(let i=0;i<videoList.length;i++){
        const id_kanala  = videoList[i].id_kanala;
        let name = kanalList.find((g) => g.id == id_kanala).name;
        let data = 
        {
            'id': videoList[i].id, 
            'ime':videoList[i].ime,
            'name': name,
            'id_kanala':id_kanala
        };
        temp.push(data);
    }
    return temp;
}

app.get('/register',(req,res)=>{
    if(req.session.loggedin && req.session.username !=''){
        res.redirect('/');
    }
    else{
        res.render('register');
        //res.sendFile(path.join(__dirname,'public','login.html'));
    }
});
app.post('/create',(req,res)=>{
    const username = String(req.body.username || '').trim();
    const password = String(req.body.password || '');
    if (username.length < 2 || password.length < 4) {
        return res.status(400).send('Username and password are too short');
    }

    const kanalList = readJsonFile('kanalList.json');
    if (kanalList.some((channel) => channel.name.toLowerCase() === username.toLowerCase())) {
        return res.status(409).send('Username is already taken');
    }

    const id = uuidv4();
    const newData =
        {
            name: username,
            password: password,
            id: id
        };
    kanalList.push(newData);
    writeJsonFile('kanalList.json', kanalList);
    req.session.loggedin = true;
    req.session.username = username;
    req.session.id_kanala = id;
    res.redirect('/');
})

app.post('/auth', function(request, response) {
	const username = String(request.body.username || '').trim();
	const password = String(request.body.password || '');
	if (username && password) {
        const kanalList = readJsonFile('kanalList.json');
		const user = kanalList.find((channel) => channel.name === username);
        if (user && user.password === password) {
            request.session.loggedin = true;
			request.session.username = username;
            request.session.id_kanala = user.id;
            response.redirect('/');
        } else {
            response.status(401).send('Invalid username or password');
        }
	} else {
        response.status(400).send('Username and password are required');
    }
});
app.post('/android_auth', function(request, response) {
    //console.log("dadasd");
	let username = request.body.username;
	let password = request.body.password;
    //console.log(username);
	if (username && password) {
        const kanalList = JSON.parse(readFileSync('./baza/kanalList.json'))
		const user = kanalList.find((g) => g.name === username);
        let data = {};
        if(typeof(user) == 'undefined')
        {
            data = {
                "id":"-1"
            }
        }
        else if(user.password===password)
        {
            request.session.loggedin = true;
			request.session.username = username;
            request.session.id_kanala = user.id;
            //console.log(typeof(user.id));
            data = {
                "id":(user.id).toString()
            }
        }
        else{
            data = {
                "id":"-1"
            }
        }
        //console.log(data);
        response.send(data);
        response.end(); 
	}
});
app.post('/upload_video', (req, res) => {
    if (!req.session.loggedin) {
        return res.status(401).send('Please log in first');
    }

    const title = String(req.body.title || '').trim();
    if (!title) {
        return res.status(400).send('Video title is required');
    }
    if (!req.files || !req.files.video) {
        return res.status(400).send('No video uploaded');
    }

    const videoFile = req.files.video;
    if (!videoFile.mimetype.startsWith('video/')) {
        return res.status(400).send('Only video files are supported');
    }

    const id = uuidv4();
    const videoPath = path.join(BASE_DIRECTORY, 'videi', `${id}.mp4`);

    videoFile.mv(videoPath, (error) => {
        if (error) {
            console.error('Video upload failed:', error);
            return res.status(500).send('Could not save the video');
        }

        const videoList = readJsonFile('videoList.json');
        videoList.push({
            id,
            ime: title,
            id_kanala: req.session.id_kanala
        });
        writeJsonFile('videoList.json', videoList);

        fs.copyFile(
            path.join(BASE_DIRECTORY, 'public', 'images', 'profile.png'),
            path.join(BASE_DIRECTORY, 'public', 'thubnails', `${id}.jpg`),
            (thumbnailError) => {
                if (thumbnailError) console.error('Thumbnail fallback failed:', thumbnailError);
                res.status(200).json({ id, title });
            }
        );
    });
});
app.post('/upload_meme',(req, res) => {
    if (!req.session.loggedin || !req.session.id_kanala) {
        return res.status(401).send('Please log in first');
    }
    if (!req.body.meme) {
        return res.status(400).send('No image received');
    }

    const id = uuidv4();
    const memeValues = Array.isArray(req.body.meme) ? req.body.meme : Object.values(req.body.meme);
    const bitmap = Buffer.from(memeValues);
    const filepath = "memes/"+id+".jpg";
    fs.appendFileSync(filepath,bitmap);
    const date = new Date();
    var data = fs.readFileSync("./baza/meme.json");
    var myObject = JSON.parse(data);
    let newData = { 
        "id":id,
        "date":date.getDate()+"/"+(date.getMonth()+1)+"/"+date.getFullYear(),
        "id_kanala":req.session.id_kanala
    }
    //console.log(newData);
    myObject.push(newData);
    var newData2 = JSON.stringify(myObject);
    writeFileSync("./baza/meme.json", newData2);
    res.status(200).send('Picture has been receved!!');
});
app.post('/upload_meme_android', async (req, res) => {
    const id = uuidv4();
    var bitmap = new Buffer.from(req.body.meme,'base64');
    const filepath = "memes/"+id+".jpg";
    fs.appendFileSync(filepath,bitmap);
    const date = new Date();
    var data = fs.readFileSync("./baza/meme.json");
    var myObject = JSON.parse(data);
    let newData = { 
        "id":id,
        "date":date.getDate()+"/"+(date.getMonth()+1)+"/"+date.getFullYear(),
        "id_kanala":req.body.id_kanala
    }
    //console.log(newData);
    myObject.push(newData);
    var newData2 = JSON.stringify(myObject);
    writeFileSync("./baza/meme.json", newData2);
    res.status(200).send('ok');
});
  

app.get('/login',(req,res)=>{
    if(req.session.loggedin && req.session.username !=''){
        res.redirect('/');
    }
    else{
        res.render('login');
        //res.sendFile(path.join(__dirname,'public','login.html'));
    }
});
app.get('/logout',(req,res)=>{
    req.session.destroy((error) => {
        if (error) {
            console.error('Logout failed:', error);
        }
        res.redirect('/');
    });
})

app.get('/memes',(req,res)=>{
    //console.log(getMemes());
    res.send(getMemes());
});

app.get('/videos',(req,res)=>{
    const n = req.query.n;
    //console.log("req.query");
    //console.log(getMoreVideos(n));
    res.send(getMoreVideos(n));
});

app.get('/',(req,res)=>{
    //console.log(req);
    res.render('index',{
        sesia: req.session,
        videi: getMoreVideos(0),
        sada:"home"
    });
});

app.post('/',(req,res)=>{
    res.send(true);
})


function getUser(index){
    const kanalList = JSON.parse(readFileSync('./baza/kanalList.json'))
    const name = kanalList.find((g)=>g.id===index);
    return name;
}
function getVbyUser(index){
    let k = [];
    const videoList = JSON.parse(readFileSync('./baza/videoList.json'))
    videoList.forEach(vid=>{
        if(index == vid.id_kanala){
            k.push(vid)
        }
    });
    return k.reverse();
}
function getCreatorVideos(channelId, currentVideoId) {
    const channel = readJsonFile('kanalList.json')
        .find((item) => String(item.id) === String(channelId));

    return readJsonFile('videoList.json')
        .filter((item) =>
            String(item.id_kanala) === String(channelId) &&
            String(item.id) !== String(currentVideoId)
        )
        .reverse()
        .slice(0, 4)
        .map((item) => ({
            ...item,
            name: channel ? channel.name : 'Creator'
        }));
}
function getMbyUser(index){
    let k = [];
    const kanalList = JSON.parse(readFileSync('./baza/kanalList.json'))
    const MemesList = JSON.parse(readFileSync('./baza/meme.json'))
    MemesList.forEach(meme=>{
        if(index == meme.id_kanala){
            k.push(meme)
        }
    });
    return k.reverse();
}

app.post('/myAcc',(req,res)=>{
    const id = req.session.id_kanala;
    const mode = req.query.mode;
    if(mode == 'video')
        res.send(getVbyUser(id))
    else
        res.send(getMbyUser(id))
})
app.post('/android_chanel',(req,res)=>{
    const id = req.query.id;
    res.send(getUser(id))
})
app.post('/chanel',(req,res)=>{
    const id = req.query.id;
    const mode = req.query.mode;
    if(mode == 'video')
        res.send(getVbyUser(id))
    else
        res.send(getMbyUser(id))
});

app.get('/chanel',(req,res)=>{
    const id = req.query.id;
    const mode = req.query.mode;
    const channel = getUser(id);
    if (!channel) {
        return res.status(404).render('not-found', {
            sesia: req.session,
            message: 'Channel not found'
        });
    }
    if(id === req.session.id_kanala)
        res.redirect('/myAcc?mode=' + mode);
    else{
        res.render('user',{
            sesia:req.session,
            data: getUser(id),
            myAcc:false,
            sada:""
        });
    }
});

app.get('/myAcc',(req,res)=>{
    if(typeof req.session.loggedin =='undefined'){
        res.redirect('login');
    }
    else{
        res.render('user',{
            sesia:req.session,
            data: getUser(req.session.id_kanala),
            myAcc:true,
            sada:""
        });
    }
});

app.get('/myAcc/studio',(req,res)=>{
    if(typeof req.session.loggedin =='undefined'){
        res.redirect('/login')
    }
    else{
        res.send("u izradi");
    }
});

app.get('/upload_meme',(req,res)=>{
    if(typeof req.session.loggedin =='undefined'){
        res.redirect('login');
    }
    else{
        res.render('upload_meme',{
            sesia:req.session,
            sada:""
        });
    }
});
app.get('/upload_video',(req,res)=>{
    if(typeof req.session.loggedin =='undefined'){
        res.redirect('login');
    }
    else{
        res.render('upload_video',{
            sesia:req.session,
            sada:""
        });
    }
});

app.get('/memes',(req,res)=>{
    const date = new Date();
    const day = date.getDate();
    res.redirect(`/newest-memes`);
});

function getMemes(){
    const temp = [];
    const MemesList = JSON.parse(readFileSync('./baza/meme.json'));
    const kanalList = JSON.parse(readFileSync('./baza/kanalList.json'))
    for(let i = MemesList.length - 1;i>Math.max(MemesList.length - 20 - 1,0);i--){
        const id_kanala = MemesList[i].id_kanala;
        let name = kanalList.find((g) => g.id == id_kanala).name;
        let data = 
        {
            'id': MemesList[i].id, 
            'id_kanala':id_kanala,
            'name':name
        };
        temp.push(data);
    }
    //console.log(temp);
    return temp;
}

function getMoreMemes(n){
    const temp = [];
    const MemesList = JSON.parse(readFileSync('./baza/meme.json'));
    const kanalList = JSON.parse(readFileSync('./baza/kanalList.json'));
    for(let i = MemesList.length - 1 - n; i >= Math.max(MemesList.length - 20 - n,0);i--){
        const id_kanala = MemesList[i].id_kanala;
        let name = kanalList.find((g) => g.id == id_kanala).name;
        let data = 
        {
            'id': MemesList[i].id, 
            'id_kanala':id_kanala,
            'name':name
        };
        temp.push(data);
    }
    //console.log(temp);
    return temp;
}
function getMoreVideos(n){
    const temp = [];
    const videoList = JSON.parse(readFileSync('./baza/videoList.json'));
    const kanalList = JSON.parse(readFileSync('./baza/kanalList.json'));
    for(let i = videoList.length - 1 - n; i >= Math.max(videoList.length - 20 - n,0);i--){
        const id_kanala = videoList[i].id_kanala;
        let name = kanalList.find((g) => g.id == id_kanala).name;
        let data = 
        {
            'id': videoList[i].id, 
            'id_kanala':id_kanala,
            'ime':videoList[i].ime,
            'name':name
        };
        temp.push(data);
    }
    //console.log(temp);
    return temp;
}


function sendImg(imgPath,res,extension){
    fs.readFile(imgPath+extension, function(err, data) {
        if(err){
            if(extension == 'png')
                res.end();
            else
                sendImg(imgPath,res,'png');
        }
        else{
            // Set the content type to image/png
            res.writeHead(200, {'Content-Type': 'image/' + extension});
            // Send the image data in the response
            res.end(data);
        }
    });
}


function getMeme(index){
    const memesList = readJsonFile('meme.json');
    const kanalList = readJsonFile('kanalList.json');
    const k = memesList.find((meme) => String(meme.id) === String(index));
    if (!k) return null;

    const kanal = kanalList.find((channel) => String(channel.id) === String(k.id_kanala));
    if (!kanal) return null;
    let data={
        'id':index,
        'name':kanal.name,
        'id_kanala':kanal.id
    }
    
    return data;
    
}

app.get('/.well-known/assetlinks.json', (req, res) => {
    const assetlinksPath = path.join(__dirname, '.well-known', 'assetlinks.json');
    res.sendFile(assetlinksPath);
});

app.get('/meme=:id',(req,res)=>{
    const id = req.params.id;
    const meme = getMeme(id);
    if (!meme) {
        return res.status(404).render('not-found', {
            sesia: req.session,
            message: 'Meme not found'
        });
    }
    res.render('meme',{
        sesia:req.session,
        meme,
        sada:""
    });
})

app.get('/id_memea=:id',(req,res)=>{
    //console.log(req.params.id);
    const id = req.params.id;
    const imgPath = `memes/${id}.`;
    sendImg(imgPath,res,'jpg');
})

app.get('/more_memes',(req,res)=>{
    const n = req.query.n;
    //console.log(req.query);
    res.send(getMoreMemes(n));
})
app.get('/newest-memes',(req,res)=>{
    res.render('memes',{
        sesia:req.session,
        memes: getMemes(),
        sada:"meme"
    });
});

app.get('/android', (req, res) => {
    res.sendFile(path.join(__dirname, 'assetlinks.json'));
});

app.get('/video',(req,res)=>{
    const id = req.query.id;
    const video = getVN(id);
    if (!video) {
        return res.status(404).render('not-found', {
            sesia: req.session,
            message: 'Video not found'
        });
    }
    res.render('video',{
        sesia:req.session,
        videi: getMoreVideos(0).filter((item) => String(item.id) !== String(video.id)),
        creatorVideos: getCreatorVideos(video.id_kanala, video.id),
        video,
        sada:"",
        mode:"skracen"
    });
});

app.get('/id_videa=:id',(req,res)=>{
    //console.log('test');
    const id = req.params.id;
    getChunks(id,req,res);
});
app.get('/android_id_videa=:id',(req,res)=>{
    //console.log(req.params.id);
    const id = req.params.id;
    getChunks2(id,req,res);
});
function getChunks2(index,req,res){
    const videoPath = `videi/${index}.mp4`;
    const videoStat = fs.statSync(videoPath);

    const fileSize = videoStat.size;

    const videoRange = req.headers.range;

    if (videoRange) {

    const parts = videoRange.replace(/bytes=/, "").split("-");

    const start = parseInt(parts[0], 10);

    const end = parts[1]

    ? parseInt(parts[1], 10)

    : fileSize-1;

    const chunksize = (end-start) + 1;

    const file = fs.createReadStream(videoPath, {start, end});

    const head = {

    'Content-Range': `bytes ${start}-${end}/${fileSize}`,

    'Accept-Ranges': 'bytes',

    'Content-Length': chunksize,

    'Content-Type': 'video/mp4',

    };

    res.writeHead(206, head);

    file.pipe(res);

    } else {

    const head = {

    'Content-Length': fileSize,

    'Content-Type': 'video/mp4',

    };

    res.writeHead(200, head);

    fs.createReadStream(videoPath).pipe(res);

    }
}


/*
function getMore(){
    const videoList = require('./baza/videoList.json');
    return videoList[5];
}

app.post('/video',(req,res)=>{
    //console.log(req.body);
    const videoList = require('./baza/videoList.json');

    videoList.push(req.body);
    res.send(201);
});
*/
function getTemplates(){
    return JSON.parse(readFileSync('./baza/templates.json'));
}

app.get('/templates',(req,res)=>{
    res.render('template',{
        sesia:req.session,
        templates: getTemplates(),
        sada:"template"
    });
})

app.post('/templates',(req,res)=>{
    res.send(getTemplates())
});

app.get('/id_template=:id',(req,res)=>{
    const id = req.params.id;
    const imgPath = `templates/${id}.`;
    sendImg(imgPath,res,'jpg');
})

function getRandomInt(min, max) {
    return Math.floor(Math.random() * (max - min)) + min;
}

function sendRendomId(){
    const MemesList = JSON.parse(readFileSync('./baza/meme.json'));
    const rendomNumber = getRandomInt(0,MemesList.length - 1)

    return MemesList[rendomNumber].id;
}

app.get('/get_rendom_meme',(req,res)=>{
    const number = sendRendomId();
    //console.log(number);
    res.send({"id":number});
})

app.use((req, res) => {
    res.status(404).render('not-found', {
        sesia: req.session,
        message: 'Page not found'
    });
});

app.listen(PORT, () => {
    console.log(`App listening on http://localhost:${PORT}`);
});