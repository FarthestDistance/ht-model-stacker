<script setup lang="ts">
import { useRoute, useRouter } from 'vue-router';
import { useSessionStore } from '@/stores/session';

const route = useRoute();
const router = useRouter();
const session = useSessionStore();

async function logout() {
  session.logout();
  await router.replace({ name: 'login' });
}
</script>

<template>
  <router-view v-if="route.name === 'login'" />
  <el-container v-else-if="session.user" class="layout">
    <el-aside width="200px" class="layout-aside">
      <h2 class="logo">ModelStacker</h2>
      <el-menu router :default-active="route.path">
        <el-menu-item index="/">概览</el-menu-item>
        <el-menu-item index="/product">产品管理</el-menu-item>
        <el-menu-item index="/manufacturer">厂家管理</el-menu-item>
        <el-menu-item index="/price">价格走势</el-menu-item>
        <el-menu-item index="/submission">提交审核</el-menu-item>
      </el-menu>
      <el-button text @click="logout">退出登录</el-button>
    </el-aside>
    <el-container>
      <el-main>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html,
body,
#app {
  height: 100%;
}

body {
  font-family: system-ui, -apple-system, 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.layout {
  height: 100%;
}

.layout-aside {
  border-right: 1px solid #eee;
}

.logo {
  padding: 16px;
  font-size: 16px;
}
</style>
