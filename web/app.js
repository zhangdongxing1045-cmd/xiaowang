// 小汪管家 - 网页版 JavaScript

const { createApp } = Vue;

const app = createApp({
  data() {
    return {
      // 登录状态
      isLoggedIn: false,
      currentUser: null,
      showRegister: false,
      
      // 登录表单
      loginForm: {
        phone: '',
        password: ''
      },
      
      // 注册表单
      registerForm: {
        phone: '',
        password: '',
        confirmPassword: '',
        nickname: ''
      },
      
      // 界面状态
      currentPage: 'home',
      sidebarCollapsed: false,
      isDark: false,
      showAddPet: false,
      showPetSelector: false,
      showWeightModal: false,
      editingPet: null,
      
      // 宠物数据
      pets: [],
      currentPet: null,
      petForm: {
        name: '',
        breed: '',
        gender: '',
        birthDate: '',
        weight: ''
      },
      
      // 遛狗数据
      isWalking: false,
      walkStartTime: null,
      walkDuration: '00:00',
      walkReminders: [
        { time: '07:00', title: '早间遛狗', enabled: true },
        { time: '18:00', title: '晚间遛狗', enabled: true }
      ],
      walkRecords: [],
      
      // 喂食数据
      feedReminders: [
        { time: '07:00', title: '早餐', enabled: true },
        { time: '12:00', title: '午餐', enabled: true },
        { time: '18:00', title: '晚餐', enabled: true }
      ],
      feedRecords: [],
      
      // 排便数据
      poopRecords: [],
      
      // 健康数据
      weightRecords: [],
      vaccineRecords: [],
      dewormingRecords: [],
      weightForm: {
        value: ''
      },
      
      // 统计
      statsPeriod: 'week',
      
      // 计时器
      walkTimer: null
    };
  },
  
  computed: {
    todayDate() {
      const now = new Date();
      const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
      return now.toLocaleDateString('zh-CN', options);
    },
    
    todayStats() {
      const today = this.formatDate(new Date());
      const walkToday = this.walkRecords.filter(r => r.date === today).length;
      const feedToday = this.feedRecords.filter(r => r.date === today).length;
      const poopToday = this.poopRecords.filter(r => r.date === today).length;
      return { walk: walkToday, feed: feedToday, poop: poopToday };
    },
    
    poopStats() {
      const today = this.formatDate(new Date());
      const todayRecords = this.poopRecords.filter(r => r.date === today);
      return {
        normal: todayRecords.filter(r => r.status === 'normal').length,
        issue: todayRecords.filter(r => r.status !== 'normal').length
      };
    },
    
    weeklyStats() {
      return {
        feedCount: this.feedRecords.length,
        avgAmount: '--'
      };
    },
    
    weeklyPoopStats() {
      const stats = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dayName = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()];
        const dateStr = this.formatDate(date);
        const count = this.poopRecords.filter(r => r.date === dateStr).length;
        stats.push({ day: dayName, date: dateStr, count });
      }
      return stats;
    },
    
    summaryStats() {
      return {
        walkCount: this.walkRecords.length,
        walkMinutes: this.walkRecords.reduce((sum, r) => sum + (r.duration || 0), 0),
        feedCount: this.feedRecords.length,
        poopCount: this.poopRecords.length
      };
    },
    
    healthReport() {
      return {
        weightChange: this.weightRecords.length >= 2 
          ? (this.weightRecords[this.weightRecords.length - 1].value - this.weightRecords[this.weightRecords.length - 2].value).toFixed(1) + 'kg'
          : '--',
        poopHealth: this.poopStats.normal >= 5 ? '良好' : this.poopStats.normal >= 3 ? '一般' : '需关注',
        overallScore: this.walkRecords.length > 0 && this.feedRecords.length > 0 
          ? Math.min(Math.round((this.walkRecords.length * 10 + this.feedRecords.length * 8) / 2), 100) + '分'
          : '--'
      };
    },
    
    latestWeight() {
      return this.weightRecords.length > 0 ? this.weightRecords[this.weightRecords.length - 1].value : null;
    },
    
    recentRecords() {
      const records = [
        ...this.walkRecords.map(r => ({ ...r, icon: '🦮', title: `遛狗 ${r.duration}分钟`, type: 'walk' })),
        ...this.feedRecords.map(r => ({ ...r, icon: '🍖', title: `喂食 ${r.foodType}`, type: 'feed' })),
        ...this.poopRecords.map(r => ({ ...r, icon: '💩', title: `排便 ${this.getPoopStatus(r.status)}`, type: 'poop' }))
      ];
      return records.sort((a, b) => new Date(b.createTime) - new Date(a.createTime)).slice(0, 5);
    }
  },
  
  mounted() {
    this.checkLoginStatus();
    this.initTheme();
  },
  
  methods: {
    // ===== 登录注册 =====
    checkLoginStatus() {
      const userData = localStorage.getItem('userData');
      if (userData) {
        const parsed = JSON.parse(userData);
        this.isLoggedIn = true;
        this.currentUser = parsed.user;
        this.loadUserData(parsed.user.phone);
      }
    },
    
    validatePhone(phone) {
      return /^1[3-9]\d{9}$/.test(phone);
    },
    
    login() {
      const { phone, password } = this.loginForm;
      
      if (!phone) {
        alert('请输入手机号');
        return;
      }
      
      if (!this.validatePhone(phone)) {
        alert('请输入正确的手机号');
        return;
      }
      
      if (!password) {
        alert('请输入密码');
        return;
      }
      
      // 获取用户列表
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const user = users.find(u => u.phone === phone && u.password === password);
      
      if (user) {
        // 登录成功
        const userData = {
          user: { phone: user.phone, nickname: user.nickname },
          timestamp: Date.now()
        };
        localStorage.setItem('userData', JSON.stringify(userData));
        
        this.isLoggedIn = true;
        this.currentUser = userData.user;
        this.loginForm = { phone: '', password: '' };
        
        this.loadUserData(phone);
        alert('登录成功！');
      } else {
        alert('手机号或密码错误');
      }
    },
    
    register() {
      const { phone, password, confirmPassword, nickname } = this.registerForm;
      
      if (!phone) {
        alert('请输入手机号');
        return;
      }
      
      if (!this.validatePhone(phone)) {
        alert('请输入正确的手机号');
        return;
      }
      
      if (!password || password.length < 6) {
        alert('密码至少6位');
        return;
      }
      
      if (password !== confirmPassword) {
        alert('两次密码不一致');
        return;
      }
      
      if (!nickname) {
        alert('请输入昵称');
        return;
      }
      
      // 获取现有用户
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      
      // 检查手机号是否已注册
      if (users.find(u => u.phone === phone)) {
        alert('该手机号已注册');
        return;
      }
      
      // 添加新用户
      const newUser = {
        id: 'user_' + Date.now(),
        phone,
        password,
        nickname,
        createTime: new Date().toISOString()
      };
      
      users.push(newUser);
      localStorage.setItem('users', JSON.stringify(users));
      
      // 自动登录
      const userData = {
        user: { phone: newUser.phone, nickname: newUser.nickname },
        timestamp: Date.now()
      };
      localStorage.setItem('userData', JSON.stringify(userData));
      
      this.isLoggedIn = true;
      this.currentUser = userData.user;
      this.showRegister = false;
      this.registerForm = { phone: '', password: '', confirmPassword: '', nickname: '' };
      
      this.loadUserData(phone);
      alert('注册成功！');
    },
    
    logout() {
      if (confirm('确定要退出登录吗？')) {
        // 保存当前用户数据
        this.saveUserData();
        
        localStorage.removeItem('userData');
        
        this.isLoggedIn = false;
        this.currentUser = null;
        this.pets = [];
        this.currentPet = null;
        this.walkRecords = [];
        this.feedRecords = [];
        this.poopRecords = [];
        this.weightRecords = [];
        this.vaccineRecords = [];
        this.dewormingRecords = [];
      }
    },
    
    // ===== 用户数据 =====
    loadUserData(phone) {
      const userKey = `user_data_${phone}`;
      const data = JSON.parse(localStorage.getItem(userKey) || '{}');
      
      this.pets = data.pets || [];
      this.currentPet = data.currentPet || null;
      this.walkRecords = data.walkRecords || [];
      this.feedRecords = data.feedRecords || [];
      this.poopRecords = data.poopRecords || [];
      this.weightRecords = data.weightRecords || [];
      this.vaccineRecords = data.vaccineRecords || [];
      this.dewormingRecords = data.dewormingRecords || [];
      
      // 检查是否有进行中的遛狗
      const activeWalk = data.activeWalk;
      if (activeWalk) {
        this.isWalking = true;
        this.walkStartTime = activeWalk.startTime;
        this.startWalkTimer();
      }
    },
    
    saveUserData() {
      if (!this.currentUser) return;
      
      const userKey = `user_data_${this.currentUser.phone}`;
      const data = {
        pets: this.pets,
        currentPet: this.currentPet,
        walkRecords: this.walkRecords,
        feedRecords: this.feedRecords,
        poopRecords: this.poopRecords,
        weightRecords: this.weightRecords,
        vaccineRecords: this.vaccineRecords,
        dewormingRecords: this.dewormingRecords,
        activeWalk: this.isWalking ? { startTime: this.walkStartTime } : null
      };
      
      localStorage.setItem(userKey, JSON.stringify(data));
    },
    
    // 初始化主题
    initTheme() {
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme === 'dark') {
        this.isDark = true;
        document.body.classList.add('dark');
      }
    },
    
    // 切换主题
    toggleTheme() {
      this.isDark = !this.isDark;
      document.body.classList.toggle('dark');
      localStorage.setItem('theme', this.isDark ? 'dark' : 'light');
    },
    
    // 切换页面
    switchPage(page) {
      this.currentPage = page;
    },
    
    // 同步数据
    syncData() {
      this.saveUserData();
      alert('数据已同步保存！');
    },
    
    // 格式化日期
    formatDate(date) {
      return date.toISOString().split('T')[0];
    },
    
    // 格式化时间
    formatTime(date) {
      return new Date(date).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    },
    
    // ===== 宠物管理 =====
    selectPet(pet) {
      this.currentPet = pet;
      this.saveUserData();
      this.showPetSelector = false;
    },
    
    closePetModal() {
      this.showAddPet = false;
      this.editingPet = null;
      this.petForm = { name: '', breed: '', gender: '', birthDate: '', weight: '' };
    },
    
    editPet(pet) {
      this.editingPet = pet;
      this.petForm = { ...pet };
      this.showAddPet = true;
    },
    
    savePet() {
      if (!this.petForm.name) {
        alert('请输入宠物名称');
        return;
      }
      
      if (this.editingPet) {
        const index = this.pets.findIndex(p => p.id === this.editingPet.id);
        this.pets[index] = { ...this.pets[index], ...this.petForm };
      } else {
        const newPet = {
          id: 'pet_' + Date.now(),
          ...this.petForm,
          createTime: new Date().toISOString()
        };
        this.pets.push(newPet);
        if (!this.currentPet) {
          this.selectPet(newPet);
        }
      }
      
      this.saveUserData();
      this.closePetModal();
    },
    
    // ===== 遛狗功能 =====
    startWalk() {
      this.isWalking = true;
      this.walkStartTime = new Date().toISOString();
      this.startWalkTimer();
      this.saveUserData();
    },
    
    endWalk() {
      if (this.walkTimer) {
        clearInterval(this.walkTimer);
      }
      
      const endTime = new Date();
      const startTime = new Date(this.walkStartTime);
      const duration = Math.round((endTime - startTime) / 60000);
      
      const record = {
        id: 'walk_' + Date.now(),
        date: this.formatDate(endTime),
        time: this.formatTime(endTime),
        startTime: this.walkStartTime,
        endTime: endTime.toISOString(),
        duration,
        createTime: new Date().toISOString()
      };
      
      this.walkRecords.push(record);
      this.saveUserData();
      
      this.isWalking = false;
      this.walkStartTime = null;
      this.walkDuration = '00:00';
    },
    
    startWalkTimer() {
      this.walkTimer = setInterval(() => {
        if (this.walkStartTime) {
          const start = new Date(this.walkStartTime);
          const now = new Date();
          const diff = Math.floor((now - start) / 1000);
          const minutes = Math.floor(diff / 60);
          const seconds = diff % 60;
          this.walkDuration = 
            String(Math.floor(minutes / 60)).padStart(2, '0') + ':' +
            String(minutes % 60).padStart(2, '0');
        }
      }, 1000);
    },
    
    quickWalk() {
      const record = {
        id: 'walk_' + Date.now(),
        date: this.formatDate(new Date()),
        time: this.formatTime(new Date()),
        duration: 15,
        createTime: new Date().toISOString()
      };
      this.walkRecords.push(record);
      this.saveUserData();
      alert('遛狗记录已添加！');
    },
    
    quickPoop() {
      this.switchPage('poop');
    },
    
    addWalkReminder() {
      const time = prompt('请输入提醒时间 (如: 08:00)');
      if (time) {
        this.walkReminders.push({ time, title: '遛狗提醒', enabled: true });
        this.saveUserData();
      }
    },
    
    // ===== 喂食功能 =====
    quickFeed() {
      const record = {
        id: 'feed_' + Date.now(),
        date: this.formatDate(new Date()),
        time: this.formatTime(new Date()),
        foodType: '狗粮',
        createTime: new Date().toISOString()
      };
      this.feedRecords.push(record);
      this.saveUserData();
      alert('喂食记录已添加！');
    },
    
    // ===== 排便功能 =====
    recordPoop(status) {
      const record = {
        id: 'poop_' + Date.now(),
        date: this.formatDate(new Date()),
        time: this.formatTime(new Date()),
        status,
        createTime: new Date().toISOString()
      };
      this.poopRecords.push(record);
      this.saveUserData();
      alert('排便记录已添加！');
    },
    
    getPoopStatus(status) {
      const statusMap = {
        normal: '正常',
        loose: '稀便',
        constipation: '便秘'
      };
      return statusMap[status] || status;
    },
    
    // ===== 健康功能 =====
    saveWeight() {
      if (!this.weightForm.value) {
        alert('请输入体重');
        return;
      }
      
      const record = {
        id: 'weight_' + Date.now(),
        value: parseFloat(this.weightForm.value),
        date: this.formatDate(new Date()),
        createTime: new Date().toISOString()
      };
      
      this.weightRecords.push(record);
      this.saveUserData();
      this.showWeightModal = false;
      this.weightForm.value = '';
    },
    
    addVaccine() {
      const type = prompt('请输入疫苗类型 (如: 狂犬疫苗)');
      if (type) {
        const record = {
          id: 'vaccine_' + Date.now(),
          type,
          date: this.formatDate(new Date()),
          createTime: new Date().toISOString()
        };
        this.vaccineRecords.push(record);
        this.saveUserData();
      }
    },
    
    addDeworming() {
      const type = prompt('请输入驱虫类型 (如: 体内驱虫)');
      if (type) {
        const record = {
          id: 'deworming_' + Date.now(),
          type,
          date: this.formatDate(new Date()),
          createTime: new Date().toISOString()
        };
        this.dewormingRecords.push(record);
        this.saveUserData();
      }
    }
  }
});

app.mount('#app');
