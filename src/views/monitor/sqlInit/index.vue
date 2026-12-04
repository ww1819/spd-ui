<template>
  <div class="app-container">
    <el-card shadow="never">
      <div slot="header" class="clearfix">
        <span>数据结构补全</span>
        <el-button style="float: right; padding: 3px 0" type="text" icon="el-icon-refresh" @click="loadStatus">刷新状态</el-button>
      </div>
      <el-alert
        title="用于实施/运维在不停服时执行 material 幂等脚本（补列、菜单等）。建议低峰操作；默认增量，全量需二次确认。"
        type="info"
        :closable="false"
        show-icon
        class="mb12"
      />
      <el-descriptions :column="2" border size="small" v-loading="statusLoading">
        <el-descriptions-item label="配置结构版本">{{ status.schemaVersion || '-' }}</el-descriptions-item>
        <el-descriptions-item label="库内已应用版本">{{ status.appliedVersion || '(无)' }}</el-descriptions-item>
        <el-descriptions-item label="版本是否一致">
          <el-tag :type="status.versionMatched ? 'success' : 'warning'" size="mini">
            {{ status.versionMatched ? '一致（启动会跳过）' : '不一致（启动将补全）' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="任务状态">
          <el-tag :type="status.running ? 'danger' : 'info'" size="mini">
            {{ status.running ? '执行中' : '空闲' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="增量脚本" :span="2">
          <span class="mono">{{ status.upgradeScripts || '-' }}</span>
        </el-descriptions-item>
      </el-descriptions>

      <div class="actions">
        <el-button
          type="primary"
          icon="el-icon-video-play"
          :loading="running"
          :disabled="status.running"
          v-hasPermi="['monitor:sqlinit:run', 'system:config:edit']"
          @click="handleRun(false)"
        >执行增量补全</el-button>
        <el-button
          type="warning"
          icon="el-icon-warning"
          :loading="running"
          :disabled="status.running"
          v-hasPermi="['monitor:sqlinit:run', 'system:config:edit']"
          @click="handleRun(true)"
        >执行全量补全</el-button>
      </div>

      <el-divider content-position="left">最近执行结果</el-divider>
      <pre class="result-pre">{{ resultText }}</pre>
    </el-card>
  </div>
</template>

<script>
import { getSqlInitStatus, runSqlInit } from '@/api/monitor/sqlInit'

export default {
  name: 'MonitorSqlInit',
  data() {
    return {
      statusLoading: false,
      running: false,
      status: {},
      lastResult: null
    }
  },
  computed: {
    resultText() {
      const r = this.lastResult || this.status.lastManualResult
      if (!r) return '暂无手工执行记录'
      try {
        return JSON.stringify(r, null, 2)
      } catch (e) {
        return String(r)
      }
    }
  },
  created() {
    this.loadStatus()
  },
  methods: {
    loadStatus() {
      this.statusLoading = true
      getSqlInitStatus().then(res => {
        this.status = res.data || {}
        if (this.status.lastManualResult) {
          this.lastResult = this.status.lastManualResult
        }
      }).finally(() => {
        this.statusLoading = false
      })
    },
    handleRun(forceFull) {
      const tip = forceFull
        ? '将执行全量 material 脚本（含 table/focus18 等），可能耗时较长并短暂影响库负载。确认继续？'
        : '将执行增量结构补全脚本（procedure/column/menu 等）。确认继续？'
      this.$modal.confirm(tip).then(() => {
        this.running = true
        this.$modal.loading(forceFull ? '正在全量补全，请耐心等待…' : '正在增量补全，请耐心等待…')
        return runSqlInit(forceFull)
      }).then(res => {
        this.lastResult = res.data || res
        this.$modal.msgSuccess(res.msg || '执行完成')
        this.loadStatus()
      }).catch(() => {
        this.loadStatus()
      }).finally(() => {
        this.running = false
        this.$modal.closeLoading()
      })
    }
  }
}
</script>

<style scoped>
.mb12 { margin-bottom: 12px; }
.actions { margin-top: 16px; }
.mono { font-family: Consolas, monospace; font-size: 12px; word-break: break-all; }
.result-pre {
  max-height: 420px;
  overflow: auto;
  background: #f5f7fa;
  padding: 12px;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
