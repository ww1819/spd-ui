<template>
  <div class="app-container list-page">
    <el-tabs v-model="mainTab" class="charge-item-main-tabs">
      <el-tab-pane label="收费项目维护" name="maintain">
    <div class="query-container">
      <div class="form-fields-container list-query-panel">
        <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
          <more-search-bar
            ref="moreSearchBar"
            v-model="moreSearchTypes"
            :options="moreSearchOptions"
            :storage-key="moreSearchStorageKey"
            :default-types="builtInMoreSearchDefaults"
            :auto-load="false"
            @change="onMoreSearchTypesChange"
            @search="handleQuery"
            @reset="resetQuery"
          >
            <div
              v-for="t in moreSearchTypes"
              :key="t"
              class="more-search-dynamic-field"
              :class="(t === 'valueLevel' || t === 'materialBound') ? 'more-search-field--short' : 'more-search-field--text'"
            >
              <el-select
                v-if="t === 'valueLevel'"
                v-model="queryParams.valueLevel"
                placeholder="高低值"
                clearable
                class="more-search-short-select"
              >
                <el-option v-for="opt in valueLevelOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
              </el-select>
              <el-select
                v-else-if="t === 'materialBound'"
                v-model="queryParams.materialBound"
                placeholder="是否对照"
                clearable
                class="more-search-short-select"
              >
                <el-option label="是" value="Y" />
                <el-option label="否" value="N" />
              </el-select>
              <el-input
                v-else
                v-model="queryParams[t]"
                :placeholder="moreSearchPlaceholderFor(t)"
                clearable
                class="more-search-input more-search-input--dynamic"
                @keyup.enter.native="handleQuery"
              />
            </div>
          </more-search-bar>
        </el-form>
      </div>
    </div>

    <el-row :gutter="0" class="mb8 list-toolbar">
      <div class="list-toolbar-left">
        <span class="batch-hint">
          已选 {{ crossPageSelectedCount }} 条<span v-if="crossPageSelectedCount > 0">（含跨页）</span>
        </span>
        <el-select
          v-model="batchValueLevel"
          placeholder="批量高低值"
          size="small"
          clearable
          class="more-search-short-select"
        >
          <el-option v-for="opt in valueLevelOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
        </el-select>
        <el-button
          type="primary"
          size="small"
          class="spd-btn spd-btn--primary"
          :loading="batchSaving"
          :disabled="crossPageSelectedCount === 0"
          v-hasPermi="['foundation:chargeItem:edit','foundation:material:edit']"
          @click="handleBatchSave"
        >批量设置</el-button>
        <el-button
          v-if="crossPageSelectedCount > 0"
          size="small"
          class="spd-btn spd-btn--secondary"
          @click="clearCrossPageSelection"
        >清空已选</el-button>
        <el-button
          size="small"
          class="spd-btn spd-btn--secondary"
          :loading="recalcPendingLoading"
          v-hasPermi="['foundation:chargeItem:edit','foundation:material:edit']"
          @click="handleRecalcPending"
        >重算待核销高低值</el-button>
        <el-button
          size="small"
          class="spd-btn spd-btn--secondary"
          :loading="fetching"
          v-hasPermi="['foundation:chargeItem:fetch','foundation:material:query']"
          @click="handleFetch"
        >抓取收费项目</el-button>
        <el-button
          size="small"
          class="spd-btn spd-btn--secondary"
          :loading="exporting"
          v-hasPermi="['foundation:chargeItem:export','foundation:material:export']"
          @click="handleExport"
        >下载</el-button>
      </div>
    </el-row>

    <el-table
      ref="chargeItemTable"
      v-loading="loading"
      :data="chargeItemList"
      :row-key="getChargeItemRowKey"
      class="charge-item-table"
      border
      stripe
      :cell-style="{ whiteSpace: 'nowrap' }"
      @selection-change="handleSelectionChange"
    >
      <el-table-column type="selection" width="55" align="center" fixed="left" :reserve-selection="true" />
      <el-table-column label="收费项ID" prop="chargeItemId" width="130" show-overflow-tooltip />
      <el-table-column label="收费编码" prop="chargeCode" width="120" show-overflow-tooltip />
      <el-table-column label="收费名称" prop="chargeName" min-width="200" show-overflow-tooltip />
      <el-table-column label="规格型号" prop="chargeSpeci" min-width="140" show-overflow-tooltip />
      <el-table-column label="单价" prop="chargePrice" width="90" show-overflow-tooltip />
      <el-table-column label="拼音简码" prop="referredCode" min-width="160" show-overflow-tooltip />
      <el-table-column label="是否对照" prop="materialBound" width="90" align="center">
        <template slot-scope="scope">
          <span>{{ materialBoundText(scope.row.materialBound) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="对照" width="80" align="center">
        <template slot-scope="scope">
          <el-button type="text" size="mini" @click="openBindInfoForRow(scope.row)">查看</el-button>
        </template>
      </el-table-column>
      <el-table-column label="高低值属性" width="200">
        <template slot-scope="scope">
          <div class="value-level-cell">
            <el-select
              v-model="scope.row.valueLevel"
              size="mini"
              class="value-level-select"
              :disabled="scope.row._saving"
            >
              <el-option v-for="opt in valueLevelOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
            </el-select>
            <el-button
              type="text"
              size="mini"
              :disabled="scope.row._saving"
              v-hasPermi="['foundation:chargeItem:edit','foundation:material:edit']"
              @click="saveValueLevel(scope.row)"
            >保存</el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
      </el-tab-pane>
      <el-tab-pane label="对照信息" name="bindInfo" lazy>
        <material-his-charge-bind-panel
          v-if="mainTab === 'bindInfo'"
          :fixed-charge-item-id="bindChargeItemId"
          default-scope="all"
        />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script>
import {
  listHisChargeItem,
  recalcPendingChargeValueLevels,
  fetchHisChargeItemMirror,
  exportHisChargeItem,
  updateHisChargeItemValueLevel,
  batchUpdateHisChargeItemValueLevel
} from '@/api/foundation/material'
import MaterialHisChargeBindPanel from '@/views/foundation/components/MaterialHisChargeBindPanel.vue'

export default {
  name: 'ChargeItemMaintain',
  components: { MaterialHisChargeBindPanel },
  computed: {
    crossPageSelectedCount() {
      return Object.keys(this.selectedRowMap || {}).length
    },
    moreSearchStorageKey() {
      return 'spd.foundation.chargeItem.moreSearchTypes'
    },
    builtInMoreSearchDefaults() {
      return ['chargeItemId', 'itemCode', 'name', 'speci', 'valueLevel', 'materialBound']
    }
  },
  data() {
    return {
      mainTab: 'maintain',
      bindChargeItemId: undefined,
      loading: false,
      fetching: false,
      exporting: false,
      batchSaving: false,
      recalcPendingLoading: false,
      total: 0,
      chargeItemList: [],
      selectedRowMap: {},
      batchValueLevel: undefined,
      moreSearchTypes: [],
      moreSearchOptions: [
        { value: 'chargeItemId', label: '收费项ID' },
        { value: 'itemCode', label: '收费编码' },
        { value: 'name', label: '收费名称' },
        { value: 'speci', label: '规格' },
        { value: 'valueLevel', label: '高低值' },
        { value: 'materialBound', label: '是否对照' }
      ],
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        chargeItemId: undefined,
        itemCode: undefined,
        name: undefined,
        speci: undefined,
        valueLevel: undefined,
        materialBound: undefined
      },
      valueLevelOptions: [
        { label: '高值', value: '1' },
        { label: '低值', value: '2' },
        { label: '未设置', value: '0' }
      ]
    }
  },
  created() {
    // A2：与到货验收一致，先画查询壳再拉列表
    this.moreSearchTypes = this.loadMoreSearchDefaults()
    this.onMoreSearchTypesChange()
  },
  mounted() {
    this.$nextTick(() => {
      requestAnimationFrame(() => {
        this.getList()
      })
    })
  },
  methods: {
    moreSearchPlaceholderFor(t) {
      const map = {
        chargeItemId: '收费项ID',
        itemCode: '收费编码',
        name: '收费名称',
        speci: '规格'
      }
      return map[t] || '请输入'
    },
    loadMoreSearchDefaults() {
      const bar = this.$refs.moreSearchBar
      if (bar && typeof bar.loadDefaults === 'function') {
        return bar.loadDefaults()
      }
      const fallback = this.builtInMoreSearchDefaults.slice()
      try {
        const raw = localStorage.getItem(this.moreSearchStorageKey)
        if (!raw) return fallback
        const parsed = JSON.parse(raw)
        if (!Array.isArray(parsed)) return fallback
        const allow = new Set(this.moreSearchOptions.map(o => o.value))
        const cleaned = parsed.filter(v => allow.has(v))
        return cleaned.length ? cleaned : fallback
      } catch (e) {
        return fallback
      }
    },
    applyMoreSearchToQueryParams(target) {
      const set = new Set(this.moreSearchTypes || [])
      ;['chargeItemId', 'itemCode', 'name', 'speci', 'valueLevel', 'materialBound'].forEach((k) => {
        if (!set.has(k)) target[k] = undefined
      })
    },
    onMoreSearchTypesChange() {
      this.applyMoreSearchToQueryParams(this.queryParams)
    },
    getChargeItemRowKey(row) {
      return row && row.chargeItemId != null ? String(row.chargeItemId).trim() : null
    },
    getCrossPageSelectedChargeItemIds() {
      return Object.keys(this.selectedRowMap || {}).map(k => String(k).trim()).filter(Boolean)
    },
    restorePageSelection() {
      const table = this.$refs.chargeItemTable
      if (!table || !this.chargeItemList || this.chargeItemList.length === 0) {
        return
      }
      this.chargeItemList.forEach(row => {
        const key = this.getChargeItemRowKey(row)
        if (key && this.selectedRowMap[key]) {
          table.toggleRowSelection(row, true)
        }
      })
    },
    clearCrossPageSelection() {
      this.selectedRowMap = {}
      const table = this.$refs.chargeItemTable
      if (table) {
        table.clearSelection()
      }
    },
    getList() {
      this.loading = true
      const params = { ...this.queryParams }
      this.applyMoreSearchToQueryParams(params)
      listHisChargeItem(params).then(res => {
        const rows = (res && Array.isArray(res.rows)) ? res.rows : []
        this.chargeItemList = rows.map(item => ({
          ...item,
          valueLevel: this.normalizeValueLevel(item && item.valueLevel),
          _saving: false
        }))
        this.total = res != null && res.total != null ? Number(res.total) : 0
        this.$nextTick(() => this.restorePageSelection())
      }).finally(() => {
        this.loading = false
      })
    },
    handleSelectionChange(selection) {
      const pageKeys = (this.chargeItemList || [])
        .map(row => this.getChargeItemRowKey(row))
        .filter(Boolean)
      pageKeys.forEach(key => {
        if (this.selectedRowMap[key]) {
          this.$delete(this.selectedRowMap, key)
        }
      })
      ;(selection || []).forEach(row => {
        const key = this.getChargeItemRowKey(row)
        if (key) {
          this.$set(this.selectedRowMap, key, row)
        }
      })
    },
    handleQuery() {
      this.clearCrossPageSelection()
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.clearCrossPageSelection()
      this.moreSearchTypes = this.loadMoreSearchDefaults()
      this.queryParams = {
        pageNum: 1,
        pageSize: 10,
        chargeItemId: undefined,
        itemCode: undefined,
        name: undefined,
        speci: undefined,
        valueLevel: undefined,
        materialBound: undefined
      }
      this.batchValueLevel = undefined
      this.onMoreSearchTypesChange()
      this.getList()
    },
    handleFetch() {
      this.fetching = true
      fetchHisChargeItemMirror().then(res => {
        this.$modal.msgSuccess((res && res.msg) || '抓取成功')
        this.clearCrossPageSelection()
        this.getList()
      }).finally(() => {
        this.fetching = false
      })
    },
    async handleExport() {
      this.exporting = true
      try {
        const params = { ...this.queryParams }
        this.applyMoreSearchToQueryParams(params)
        const blobData = await exportHisChargeItem(params)
        const blob = blobData instanceof Blob
          ? blobData
          : new Blob([blobData], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
        const fileName = `收费项目维护_${new Date().getTime()}.xlsx`
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = fileName
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(link.href)
        this.$modal.msgSuccess('下载成功')
      } catch (e) {
        this.$modal.msgError((e && e.message) || '下载失败')
      } finally {
        this.exporting = false
      }
    },
    normalizeValueLevel(v) {
      const s = v == null ? '' : String(v).trim()
      if (s === '1' || s === '2') return s
      return '0'
    },
    materialBoundText(v) {
      if (v === 'Y' || v === 'y' || v === true || v === 1 || v === '1') return '是'
      if (v === 'N' || v === 'n' || v === false || v === 0 || v === '0') return '否'
      return '否'
    },
    openBindInfoForRow(row) {
      this.bindChargeItemId = row && row.chargeItemId ? String(row.chargeItemId) : undefined
      this.mainTab = 'bindInfo'
    },
    saveValueLevel(row) {
      if (!row || !row.chargeItemId) {
        this.$modal.msgWarning('收费项ID不能为空')
        return
      }
      const level = this.normalizeValueLevel(row.valueLevel)
      row.valueLevel = level
      row._saving = true
      updateHisChargeItemValueLevel({
        chargeItemId: row.chargeItemId,
        valueLevel: level
      }).then(res => {
        this.$modal.msgSuccess((res && res.msg) || '保存成功')
      }).finally(() => {
        row._saving = false
      })
    },
    handleBatchSave() {
      const chargeItemIds = Array.from(new Set(this.getCrossPageSelectedChargeItemIds()))
      if (!chargeItemIds.length) {
        this.$modal.msgWarning('请先勾选要批量设置的收费项目')
        return
      }
      if (this.batchValueLevel !== '0' && this.batchValueLevel !== '1' && this.batchValueLevel !== '2') {
        this.$modal.msgWarning('请选择要批量设置的高低值属性')
        return
      }
      const levelLabel = this.valueLevelOptions.find(o => o.value === this.batchValueLevel)?.label || ''
      this.$modal.confirm(`确认将已选 ${chargeItemIds.length} 条收费项目（含跨页）批量设置为「${levelLabel}」？仅重算待核销费用明细，已核销不变。`).then(() => {
        this.batchSaving = true
        return batchUpdateHisChargeItemValueLevel({
          chargeItemIds,
          valueLevel: this.batchValueLevel
        })
      }).then(res => {
        this.$modal.msgSuccess((res && res.msg) || '批量保存成功')
        this.batchValueLevel = undefined
        this.clearCrossPageSelection()
        this.getList()
      }).catch(() => {}).finally(() => {
        this.batchSaving = false
      })
    },
    handleRecalcPending() {
      this.$modal.confirm('按当前收费项高低值标志重算全部待核销费用明细？已核销/已退费不会改写。').then(() => {
        this.recalcPendingLoading = true
        return recalcPendingChargeValueLevels()
      }).then(res => {
        this.$modal.msgSuccess((res && res.msg) || '重算完成')
      }).catch(() => {}).finally(() => {
        this.recalcPendingLoading = false
      })
    }
  }
}
</script>

<style scoped>
.batch-hint {
  line-height: 32px;
  font-size: 13px;
  color: #606266;
  margin-right: 4px;
}

.value-level-cell {
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
}

.value-level-select {
  width: 110px;
  margin-right: 8px;
  flex-shrink: 0;
}

.charge-item-table ::v-deep .el-table__header-wrapper th .cell,
.charge-item-table ::v-deep .el-table__fixed-header-wrapper th .cell {
  white-space: nowrap !important;
  line-height: 20px !important;
}

.charge-item-table ::v-deep td .cell {
  white-space: nowrap !important;
  line-height: 20px !important;
}
</style>
