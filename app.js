let express = require("express");
let http_server = require("http").Server(express());
let io_server = require("socket.io")(http_server);

const multer = require("multer");
const path = require("path");
const { exec } = require("child_process");
let slamProcess = null;
const upload = multer({ dest: "/data/uploads/" });

let app = express();
let http_publisher = require("http").Server(app);
let io_publisher = require("socket.io")(http_publisher);

// setting express
app.set("views", __dirname + "/views");
app.set("view engine", "ejs");
app.use(express.static(__dirname + "/public"));

// render browser
app.get("/", function (req, res) {
  res.render("welcome.ejs");
});

app.get("/slam", function (req, res) {
  res.render("index.ejs");  // 기존 SLAM viewer
});

app.get("/pannellum", function (req, res) {
  res.render("pannellum.ejs");
});

const poseApi = require("./api/poses");
app.use("/api/poses", poseApi);


io_server.on("connection", function (socket) {
  console.log(`Connected - ID: ${socket.id}`);

  socket.on("map_publish", function (msg) {
    io_publisher.emit("map_publish", msg);
  });

  socket.on("frame_publish", function (msg) {
    io_publisher.emit("frame_publish", msg);
  });

  socket.on("keyframe_publish", function (msg) {
    io_publisher.emit("keyframe_publish", msg);
  });

  socket.on("disconnect", function () {
    console.log(`Disconnected - ID: ${socket.id}`);
  });
});

// io_publisher.on("connection", function (socket) {
//   socket.on("signal", function (msg) {
//     io_server.emit("signal", msg);
//   });
// });




// io_publisher.on("connection", (socket) => {
//   socket.on("signal", (msg) => {
//     console.log("hi")
//     if (msg === "reset") {
//       console.log("서버에서 받은 signal:", msg);
//     }
    
//     if (msg === "start") {
//       if (slamProcess) {
//         console.log("SLAM already running");
//         return;
//       }

//       const cmd = './run_video_slam -v /data/orb_vocab.fbow -c /stella_vslam/example/dense/dense_hd.yaml -m /data/example_inspection_flight_drz_hd.mp4 --frame-skip 3 -o /data/example_inspection_flight_drz_hd.db -p /data/example_inspection_flight_drz_hd.ply -k /data/example_inspection_flight_drz_keyframes_hd/';
//       slamProcess = exec(cmd, (err, stdout, stderr) => {
//         if (err) {
//           console.error("실행 오류:", err);
//         } else {
//           console.log("SLAM 종료됨");
//         }
//         slamProcess = null;
//       });

//       slamProcess.stdout.on("data", (data) => process.stdout.write(data));
//       slamProcess.stderr.on("data", (data) => process.stderr.write(data));
//     }

//     else {
//       io_server.emit("signal", msg);  // 기존 메시지 relay 유지
//     }
//   });
// });

app.post("/upload", upload.single("video"), (req, res) => {
  const uploadedPath = req.file.path;
  console.log("업로드된 파일 경로:", uploadedPath);

  const cmd = `./run_video_slam -v /data/orb_vocab.fbow -c /stella_vslam/example/dense/dense_hd.yaml -m ${uploadedPath} -p /data/example.ply && node js/UploadPlyToDb.js`;

  slamProcess = exec(cmd, (err, stdout, stderr) => {
    if (err) {
      console.error("실행 오류:", err);
      return res.status(500).send("SLAM 실행 실패");
    } else {
      console.log("SLAM 종료됨");
      return res.send("SLAM 실행 완료");
    }
  });

  slamProcess.stdout.on("data", (data) => process.stdout.write(data));
  slamProcess.stderr.on("data", (data) => process.stderr.write(data));
});

// WebSocket으로 start/reset 받기
io_server.on("connection", (socket) => {
  console.log("WebSocket 연결됨:", socket.id);

  socket.on("signal", (msg) => {
    console.log("WebSocket signal:", msg);

    if (msg === "reset") {
      // 여기에 실제 reset 로직 넣을 수 있음 (예: API 호출, 파일 삭제 등)
      console.log("Reset 요청됨 (예시)");
    }

    if (msg === "start") {
      if (slamProcess) {
        console.log("SLAM already running");
        return;
      }

      const cmd = `./run_video_slam -v /data/orb_vocab.fbow -c /stella_vslam/example/dense/dense_hd.yaml -m /data/test.mp4 --frame-skip 3 -p /data/example.ply && node js/UploadPlyToDb.js`;

      slamProcess = exec(cmd, (err, stdout, stderr) => {
        if (err) {
          console.error("실행 오류:", err);
        } else {
          console.log("SLAM 종료됨");
        }
        slamProcess = null;
      });

      slamProcess.stdout.on("data", (data) => process.stdout.write(data));
      slamProcess.stderr.on("data", (data) => process.stderr.write(data));
    }
  });
});


http_server.listen(3000, function () {
  console.log("WebSocket: listening on *:3000");
});

http_publisher.listen(3001, function () {
  console.log("HTTP server: listening on *:3001")
});
