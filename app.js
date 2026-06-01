const express = require( "express" );
const multer = require( "multer" );
const fs = require( "fs" );
const path = require( "path" );
const dotenv = require( "dotenv" );
const OpenAI = require( "openai" );

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

const upload = multer({
    dest: "uploads/"
});

app.set( "view engine", "ejs" );
app.use( express.urlencoded({ extended: true }) );
app.use( express.static( path.join( __dirname, "public" ) ) );

app.get( "/", ( req, res ) => {
    res.render( "index" );
});

app.post( "/summary", upload.single( "meeting_file" ), async ( req, res ) => {
    try {
        if ( !req.file ) {
            return res.send( "파일이 업로드되지 않았습니다." );
        }

        const file_path = req.file.path;
        const meeting_text = fs.readFileSync( file_path, "utf-8" );

        const summary_result = await getMeetingSummary( meeting_text );

        fs.unlinkSync( file_path );

        res.render( "result", {
            summary_result
        });
    } catch ( error ) {
        console.error( error );
        res.send( "회의록 요약 중 오류가 발생했습니다." );
    }
});

async function getMeetingSummary( meeting_text ) {
    const prompt = `
아래 회의 내용을 바탕으로 회의록을 정리해 주세요.

조건:
1. 불필요한 잡담은 제거
2. 핵심 내용 위주로 정리
3. 결정사항과 할 일을 분리
4. 할 일은 담당자가 있으면 담당자도 표시
5. Markdown 형식으로 출력

출력 형식:

# 회의 요약

## 1. 주요 논의 내용
-

## 2. 결정사항
-

## 3. 할 일
| 담당자 | 할 일 | 비고 |
|---|---|---|

## 4. 이슈 및 추가 확인 필요사항
-

회의 내용:
${meeting_text}
`;

    const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
            {
                role: "user",
                content: prompt
            }
        ],
        temperature: 0.2
    });

    return response.choices[0].message.content;
}

app.listen( port, () => {
    console.log( `server running: http://localhost:${port}` );
});