<template>
  <div class="app-container list-page master-snapshot-page">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-select
              v-model="queryParams.entityType"
              placeholder="实体类型"
              clearable
              class="apply-query-field"
            >
              <el-option
                v-for="o in entityTypeOptions"
                :key="o.value"
                :label="o.label"
                :value="o.value"
              />
            </el-select>
            <el-input
              v-model="queryParams.entityId"
              placeholder="实体主键"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="mb8 list-toolbar">
      <div class="list-toolbar-left" />
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList" />
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
      <el-table
        ref="snapshotTable"
        v-loading="loading"
        :data="pageList"
        class="table-compact apply-main-table"
        border
        stripe
        row-key="id"
        :height="mainTableHeight"
        @selection-change="handleSelectionChange"
      >
        <el-table-column label="快照主键" prop="id" min-width="260" show-overflow-tooltip resizable />
        <el-table-column type="selection" width="55" align="center" class-name="apply-select-col" />
        <el-table-column label="序号" type="index" width="60" align="center" class-name="apply-index-col" :index="indexMethod" />
        <el-table-column label="类型" prop="entityType" width="160" align="center" show-overflow-tooltip resizable />
        <el-table-column label="实体主键" prop="entityId" width="140" align="center" show-overflow-tooltip resizable />
        <el-table-column label="操作人" prop="createBy" width="110" align="center" show-overflow-tooltip resizable />
        <el-table-column label="时间" prop="createTime" width="180" align="center" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span>{{ formatCreateTime(scope.row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center" class-name="apply-action-col">
          <template slot-scope="scope">
            <el-button
              type="text"
              size="small"
              style="padding: 0 5px; margin: 0;"
              @click="openDetail(scope.row)"
            >查看</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="apply-pagination-wrap apply-pager-bar" ref="paginationWrap">
        <div class="pagination-summary">
          <span class="summary-label">合计：</span>
          共 {{ total }} 条
        </div>
        <pagination
          :total="total"
          :page.sync="queryParams.pageNum"
          :limit.sync="queryParams.pageSize"
          @pagination="onPagination"
        />
      </div>
    </div>

    <MasterSnapshotDetailDialog v-if="detailOpen" />
  </div>
</template>

<script>
import { listMasterSnapshot } from '@/api/foundation/masterSnapshot'

export default {
  name: 'FoundationMasterSnapshot',
  components: {
    MasterSnapshotDetailDialog: () => import('./components/MasterSnapshotDetailDialog')
  },
  data() {
    return {
      loading: false,
      showSearch: true,
      mainTableHeight: 400,
      /** 接口全量（最多 200），前端分页 */
      allList: [],
      ids: [],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        entityType: undefined,
        entityId: undefined
      },
      entityTypeOptions: [
        { label: '供应商', value: 'SUPPLIER' },
        { label: '生产厂家', value: 'FACTORY' },
        { label: '科室', value: 'DEPARTMENT' },
        { label: '库房分类', value: 'WAREHOUSE_CATEGORY' },
        { label: '财务分类', value: 'FINANCE_CATEGORY' }
      ],
      detailOpen: false,
      detailRow: null,
      detailTab: 'before'
    }
  },
  computed: {
    total() {
      return (this.allList || []).length
    },
    pageList() {
      const size = Number(this.queryParams.pageSize) || 10
      const page = Math.max(1, Number(this.queryParams.pageNum) || 1)
      const start = (page - 1) * size
      return (this.allList || []).slice(start, start + size)
    }
  },
  watch: {
    showSearch() {
      this.scheduleLayoutRefresh()
    },
    total() {
      this.scheduleLayoutRefresh()
    }
  },
  created() {
    // A2：与到货验收一致，不在 created 同步拉数
  },
  mounted() {
    this.scheduleLayoutRefresh()
    window.addEventListener('resize', this.onWindowResize)
    this.$nextTick(() => {
      requestAnimationFrame(() => {
        this.getList()
      })
    })
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onWindowResize)
  },
  methods: {
    onWindowResize() {
      this.updateMainTableHeight()
    },
    scheduleLayoutRefresh() {
      const run = () => this.updateMainTableHeight()
      this.$nextTick(() => {
        run()
        requestAnimationFrame(() => {
          run()
          ;[50, 120, 300].forEach((ms) => setTimeout(run, ms))
        })
      })
    },
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel
      const pagWrap = this.$refs.paginationWrap
      if (!panel || !panel.getBoundingClientRect) return
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height
      if (!panelH) return
      const pagH = Math.max((pagWrap && pagWrap.offsetHeight) || 0, 56) + 8
      const next = Math.floor(panelH - pagH)
      const height = Math.max(200, next)
      if (Math.abs(this.mainTableHeight - height) >= 2) {
        this.mainTableHeight = height
      }
      this.$nextTick(() => {
        const table = this.$refs.snapshotTable
        if (table && table.doLayout) table.doLayout()
      })
    },
    indexMethod(index) {
      const size = Number(this.queryParams.pageSize) || 10
      const page = Math.max(1, Number(this.queryParams.pageNum) || 1)
      return (page - 1) * size + index + 1
    },
    formatCreateTime(row) {
      const t = row && (row.createTime || row.create_time)
      if (!t) return '—'
      return this.parseTime(t, '{y}-{m}-{d} {h}:{i}:{s}') || String(t)
    },
    getList() {
      this.loading = true
      const { entityType, entityId } = this.queryParams
      listMasterSnapshot({ entityType, entityId }).then(res => {
        this.allList = res.data || []
        const maxPage = Math.max(1, Math.ceil(this.total / (this.queryParams.pageSize || 10)) || 1)
        if (this.queryParams.pageNum > maxPage) {
          this.queryParams.pageNum = maxPage
        }
        this.loading = false
        this.scheduleLayoutRefresh()
      }).catch(() => {
        this.allList = []
        this.loading = false
        this.scheduleLayoutRefresh()
      })
    },
    onPagination() {
      this.$nextTick(() => {
        const table = this.$refs.snapshotTable
        if (table && table.clearSelection) table.clearSelection()
        this.scheduleLayoutRefresh()
      })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.queryParams = {
        pageNum: 1,
        pageSize: 10,
        entityType: undefined,
        entityId: undefined
      }
      this.resetForm('queryForm')
      this.getList()
    },
    handleSelectionChange(selection) {
      this.ids = (selection || []).map(item => item.id)
    },
    openDetail(row) {
      this.detailRow = row
      this.detailTab = 'before'
      this.detailOpen = true
    },
    formatJson(s) {
      if (!s) return ''
      try {
        return JSON.stringify(JSON.parse(s), null, 2)
      } catch (e) {
        return s
      }
    }
  }
}
</script>
