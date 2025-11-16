// 导入express框架
const express = require('express');
const path = require('path');
const fs = require('fs');

// 创建express应用
const app = express();

// 设置端口号，如果环境变量有指定就用环境的，否则用3000
const PORT = process.env.PORT || 3000;

// ✅ 中间件配置
// 解析JSON格式的请求体
app.use(express.json());
// 解析URL编码格式的请求体
app.use(express.urlencoded({ extended: true }));
// 设置静态文件目录（前端文件放在public文件夹）
app.use(express.static('public'));

// ✅ 数据文件路径
const MESSAGES_FILE = path.join(__dirname, 'data', 'messages.json');

// ✅ 确保数据目录存在
function ensureDataDir() {
    const dataDir = path.dirname(MESSAGES_FILE);
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
        console.log('📁 创建数据目录:', dataDir);
    }
}

// ✅ 读取留言数据
function readMessages() {
    try {
        ensureDataDir(); // 确保目录存在
        
        if (fs.existsSync(MESSAGES_FILE)) {
            const data = fs.readFileSync(MESSAGES_FILE, 'utf8');
            console.log('📖 读取到留言数据');
            return JSON.parse(data);
        } else {
            console.log('📝 留言数据文件不存在，创建新文件');
            // 如果文件不存在，创建空数组并保存
            const emptyMessages = [];
            saveMessages(emptyMessages);
            return emptyMessages;
        }
    } catch (error) {
        console.error('❌ 读取留言数据失败:', error);
        return [];
    }
}

// ✅ 保存留言数据
function saveMessages(messages) {
    try {
        ensureDataDir(); // 确保目录存在
        fs.writeFileSync(MESSAGES_FILE, JSON.stringify(messages, null, 2));
        console.log('💾 留言数据保存成功');
        return true;
    } catch (error) {
        console.error('❌ 保存留言数据失败:', error);
        return false;
    }
}

// ✅ API路由 - 获取所有留言
app.get('/api/messages', (req, res) => {
    console.log('📨 收到获取留言请求');
    const messages = readMessages();
    res.json({ 
        success: true, 
        data: messages,
        count: messages.length 
    });
});

// ✅ API路由 - 添加新留言
app.post('/api/messages', (req, res) => {
    console.log('📨 收到发布留言请求:', req.body);
    
    const { name, text } = req.body;
    
    // 验证数据
    if (!name || !text) {
        return res.status(400).json({ 
            success: false, 
            message: '昵称和内容不能为空' 
        });
    }
    
    if (name.length > 20) {
        return res.status(400).json({ 
            success: false, 
            message: '昵称不能超过20个字符' 
        });
    }
    
    if (text.length > 500) {
        return res.status(400).json({ 
            success: false, 
            message: '留言内容不能超过500个字符' 
        });
    }
    
    const messages = readMessages();
    const newMessage = {
        id: Date.now().toString(), // 生成唯一ID
        name: name.trim(),
        text: text.trim(),
        time: new Date().toLocaleString('zh-CN'),
        ip: req.ip || req.connection.remoteAddress
    };
    
    // 添加到留言列表
    messages.push(newMessage);
    
    if (saveMessages(messages)) {
        console.log('✅ 留言发布成功:', newMessage.name);
        res.json({ 
            success: true, 
            message: '留言发布成功！', 
            data: newMessage 
        });
    } else {
        console.error('❌ 留言保存失败');
        res.status(500).json({ 
            success: false, 
            message: '保存失败，请稍后重试' 
        });
    }
});

// ✅ API路由 - 清空所有留言
app.delete('/api/messages', (req, res) => {
    console.log('📨 收到清空留言请求');
    
    if (saveMessages([])) {
        console.log('✅ 留言清空成功');
        res.json({ 
            success: true, 
            message: '已清空所有留言' 
        });
    } else {
        res.status(500).json({ 
            success: false, 
            message: '清空失败' 
        });
    }
});

// ✅ 提供前端页面
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ✅ 启动服务器
app.listen(PORT, () => {
    console.log('🚀 服务器启动成功！');
    console.log(`📍 本地访问: http://localhost:${PORT}`);
    console.log(`📝 数据文件: ${MESSAGES_FILE}`);
    console.log('⏰ 启动时间:', new Date().toLocaleString());
});

// ✅ 优雅关闭处理
process.on('SIGINT', () => {
    console.log('👋 服务器正在关闭...');
    process.exit(0);
});