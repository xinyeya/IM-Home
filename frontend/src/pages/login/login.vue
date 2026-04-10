<template>
  <view class="container">
    <view class="title">IM Home</view>
    <view class="form">
      <input class="input" type="text" v-model="username" placeholder="请输入用户名" />
      <input class="input" type="password" v-model="password" placeholder="请输入密码" />
      <button class="btn" @click="login">登录</button>
      <view class="tips">没有账号？使用 <text class="demo-fill" @click="fillDemo">demo</text> 账号体验</view>
    </view>
  </view>
</template>

<script>
import config from '../../config.js';

export default {
  data() {
    return {
      username: '',
      password: ''
    };
  },
  methods: {
    fillDemo() {
      this.username = 'demo';
      this.password = '123456';
    },
    async login() {
      if (!this.username || !this.password) {
        uni.showToast({ title: '请输入用户名和密码', icon: 'none' });
        return;
      }
      try {
        const res = await uni.request({
          url: `${config.baseURL}/api/login`,
          method: 'POST',
          data: {
            username: this.username,
            password: this.password
          }
        });
        
        if (res.data && res.data.success) {
          uni.setStorageSync('user', res.data.user);
          uni.showToast({ title: '登录成功' });
          setTimeout(() => {
            uni.redirectTo({ url: '/pages/index/index' });
          }, 1000);
        } else {
          uni.showToast({ title: res.data.msg || '登录失败', icon: 'none' });
        }
      } catch (err) {
        uni.showToast({ title: '网络错误', icon: 'none' });
      }
    }
  }
};
</script>

<style>
page {
  background-color: #f5f5f5;
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100vh;
}
.container {
  padding: 40px 30px;
  display: flex;
  flex-direction: column;
  align-items: center;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.05);
  width: 100%;
  max-width: 400px;
  box-sizing: border-box;
}
.title {
  font-size: 26px;
  font-weight: bold;
  margin-bottom: 30px;
  color: #333;
}
.form {
  width: 100%;
}
.input {
  width: 100%;
  height: 44px;
  border: 1px solid #e0e0e0;
  border-radius: 6px;
  margin-bottom: 20px;
  padding: 0 15px;
  box-sizing: border-box;
  font-size: 15px;
  transition: border-color 0.3s;
}
.input:focus {
  border-color: #007aff;
  outline: none;
}
.btn {
  width: 100%;
  height: 44px;
  background: linear-gradient(90deg, #5b8cff 0%, #7c5cff 100%);
  color: #fff;
  border-radius: 22px;
  line-height: 44px;
  font-size: 16px;
  border: none;
}
.btn::after {
  border: none;
}
.tips {
  margin-top: 20px;
  font-size: 13px;
  color: #999;
  text-align: center;
}
.demo-fill {
  color: #5b8cff;
  cursor: pointer;
}
</style>
