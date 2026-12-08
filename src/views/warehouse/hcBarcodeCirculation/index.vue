<template>
  <div class="app-container list-page hc-barcode-trace hc-barcode-trace-page">
    <div class="form-fields-container list-query-panel">
      <el-form ref="queryForm" :model="queryParams" size="small" :inline="true" class="query-form trace-query-form">
        <el-form-item label="条码">
          <el-input
            v-model="queryParams.barcodeValue"
            placeholder="条码值模糊匹配"
            clearable
            style="width: 220px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
        <el-form-item label="产品编码">
          <el-input
            v-model="queryParams.materialCode"
            placeholder="产品编码模糊匹配"
            clearable
            style="width: 180px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
        <el-form-item label="手术单名">
          <el-input
            v-model="queryParams.billNo"
            placeholder="单据号/手术单模糊匹配"
            clearable
            style="width: 200px"
            @keyup.enter.native="handleQuery"
          />
        </el-form-item>
        <el-form-item class="trace-query-actions">
          <el-button
            size="small"
            class="spd-btn spd-btn--secondary"
            @click="handleExport"
            v-hasPermi="['hc:barcode:public:circulation:export']"
          >导出追溯报告</el-button>
          <el-button type="primary" size="small" class="spd-btn spd-btn--primary" @click="handleQuery">查询</el-button>
          <el-button size="small" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>
    </div>

    <el-card shadow="never" class="trace-flow-card">
      <div class="trace-flow-head">
        <div class="trace-flow-title">单品流通履历图</div>
        <div class="trace-flow-tools">
          <el-radio-group v-model="traceDirection" size="mini" @change="onTraceDirectionChange">
            <el-radio-button label="forward">正向追溯</el-radio-button>
            <el-radio-button label="reverse">反向追溯</el-radio-button>
          </el-radio-group>
          <div class="trace-legend">
            <span class="legend-item"><i class="legend-dot legend-dot--current" />当前节点</span>
            <span class="legend-item"><i class="legend-check el-icon-success" />已完成</span>
          </div>
        </div>
      </div>

      <div class="trace-flow-body" v-loading="flowLoading">
        <div class="trace-flow-track" :class="{ 'is-reverse': traceDirection === 'reverse' }">
          <div
            v-for="(node, idx) in displayNodes"
            :key="node.key"
            class="trace-node"
            :class="[
              'is-' + node.status,
              { 'is-last': idx === displayNodes.length - 1 }
            ]"
          >
            <div class="trace-node-connector" v-if="idx < displayNodes.length - 1">
              <span class="trace-node-arrow" />
            </div>
            <el-popover
              placement="top"
              trigger="hover"
              :open-delay="80"
              :visible-arrow="true"
              popper-class="hc-trace-node-tip-popper"
            >
              <div class="tip-title">{{ node.label }}</div>
              <div v-for="(item, li) in node.tipFields" :key="li" class="tip-line">
                <span class="tip-k">{{ item.label }}:</span>
                <span class="tip-v">{{ item.value }}</span>
              </div>
              <div slot="reference" class="trace-node-ref">
                <div class="trace-node-mark">
                  <i
                    v-if="node.status === 'done' || node.status === 'settled' || node.status === 'current'"
                    class="el-icon-check"
                  />
                  <i v-else :class="node.icon" class="trace-node-icon" />
                </div>
                <div class="trace-node-label">{{ node.label }}</div>
                <div class="trace-node-place">{{ node.place || '—' }}</div>
                <div class="trace-node-time">{{ node.timeText }}</div>
                <div class="trace-node-sub">{{ node.subPlace }}</div>
              </div>
            </el-popover>
          </div>
        </div>
      </div>
    </el-card>

    <el-card shadow="never" class="trace-detail-card" ref="detailCard">
      <el-table
        v-loading="loading"
        :data="dataList"
        border
        stripe
        class="trace-detail-table"
        :height="tableHeight"
      >
        <el-table-column label="标签码" prop="barcodeValue" min-width="150" show-overflow-tooltip />
        <el-table-column label="单据类型" min-width="100" align="center">
          <template slot-scope="scope">
            <el-tag size="mini" :type="billTagType(scope.row)" effect="plain">{{ billTagText(scope.row) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="业务节点" prop="billNo" min-width="120" show-overflow-tooltip />
        <el-table-column label="业务类型" prop="eventName" min-width="130" show-overflow-tooltip />
        <el-table-column label="产品名称" prop="materialName" min-width="150" show-overflow-tooltip />
        <el-table-column label="规格型号" min-width="140" show-overflow-tooltip>
          <template slot-scope="scope">
            <span>{{ formatSpecModel(scope.row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="批号 / 有效期" min-width="140" show-overflow-tooltip>
          <template slot-scope="scope">
            <span>{{ formatBatchExpiry(scope.row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="数量" prop="qty" width="70" align="center" />
        <el-table-column label="操作人" prop="operatorName" width="90" show-overflow-tooltip />
        <el-table-column label="操作时间" width="160" align="center">
          <template slot-scope="scope">
            <span>{{ formatEventTime(scope.row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="科室/仓库" min-width="120" show-overflow-tooltip>
          <template slot-scope="scope">
            <span>{{ formatHolder(scope.row) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="计费状态" width="90" align="center">
          <template slot-scope="scope">
            <el-tag size="mini" :type="billingTagType(scope.row)">{{ billingText(scope.row) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="备注" prop="remark" min-width="120" show-overflow-tooltip />
      </el-table>

    </el-card>
  </div>
</template>

<script>
import { listHcBarcodeCirculation } from '@/api/warehouse/hcBarcodePublic'

/** 固定履历节点（已去掉中心库入库） */
const TRACE_NODE_DEFS = [
  { key: 'supplierArrival', label: '供应商到货', place: '供应商', reach: 0, icon: 'el-icon-truck' },
  { key: 'arrivalAccept', label: '到货验收', place: '中心库', reach: 1, icon: 'el-icon-document-checked' },
  { key: 'udiCode', label: 'UDI/赋码', place: '中心库', reach: 2, icon: 'el-icon-price-tag' },
  { key: 'pickShip', label: '拣货配送', place: '中心库', reach: 3, icon: 'el-icon-s-promotion' },
  { key: 'orReceive', label: '手术间接收', place: '手术间', reach: 4, icon: 'el-icon-receiving' },
  { key: 'followUse', label: '跟台使用', place: '手术间', reach: 5, icon: 'el-icon-first-aid-kit' },
  { key: 'consumeConfirm', label: '消耗确认', place: '消耗计费', reach: 6, icon: 'el-icon-s-claim' },
  { key: 'settleWriteoff', label: '结算核销', place: '已结算核销', reach: 7, icon: 'el-icon-s-finance' }
]

export default {
  name: 'HcBarcodeCirculation',
  data() {
    return {
      loading: false,
      flowLoading: false,
      total: 0,
      dataList: [],
      flowRows: [],
      /** 与库存明细一致的行高；表高按明细区剩余空间测算，保证页底 8px 留白 */
      tableRowHeight: 42,
      tableHeaderHeight: 42,
      tableHeight: 420,
      maxDetailRows: 9,
      traceDirection: 'forward',
      queryParams: {
        pageNum: 1,
        pageSize: 9,
        hcBarcodeMasterId: undefined,
        barcodeValue: undefined,
        materialCode: undefined,
        billNo: undefined
      }
    }
  },
  computed: {
    /** 流水推到的最高节点下标；无数据为 -1 */
    reachedIndex() {
      let max = -1
      const rows = this.flowRows || []
      for (let i = 0; i < rows.length; i++) {
        const idx = this.eventReachIndex(rows[i])
        if (idx > max) max = idx
      }
      // 主档已消耗则至少到消耗确认
      const consumed = rows.some(r => {
        const s = String(r.masterStatus || r.master_status || '').toUpperCase()
        return s === 'CONSUMED'
      })
      if (consumed && max < 6) max = 6
      return max
    },
    displayNodes() {
      const reached = this.reachedIndex
      const lastIdx = TRACE_NODE_DEFS.length - 1
      const nodes = TRACE_NODE_DEFS.map((def) => {
        let status = 'pending'
        if (reached < 0) {
          status = 'pending'
        } else if (def.reach < reached) {
          status = 'done'
        } else if (def.reach === reached) {
          status = reached >= lastIdx ? 'settled' : 'current'
        }
        const tipRow = this.pickTipRowForNode(def.reach)
        const holder = tipRow ? this.formatHolder(tipRow) : ''
        return {
          ...def,
          status,
          tipFields: this.buildTipFields(tipRow, def),
          timeText: tipRow ? this.formatNodeClock(tipRow) : '—',
          subPlace: tipRow
            ? ((holder && holder !== '—') ? holder : (def.place || '—'))
            : '—'
        }
      })
      return this.traceDirection === 'reverse' ? nodes.slice().reverse() : nodes
    }
  },
  created() {
    this.getList()
  },
  mounted() {
    this.$nextTick(() => this.updateTableHeight())
    window.addEventListener('resize', this.updateTableHeight)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.updateTableHeight)
  },
  methods: {
    /** 明细表占满卡片剩余高度，页面顶/底 8px 留白不被内容顶掉 */
    updateTableHeight() {
      const card = this.$refs.detailCard && this.$refs.detailCard.$el
      if (!card) return
      const body = card.querySelector('.el-card__body')
      if (!body) return
      const style = window.getComputedStyle(body)
      const pad =
        (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0)
      const minH = this.tableHeaderHeight + this.tableRowHeight
      const next = Math.max(Math.floor(body.clientHeight - pad), minH)
      if (next !== this.tableHeight) {
        this.tableHeight = next
      }
    },
    /** 事件码映射到履历节点下标（达到该节点即视为此前节点已完成） */
    eventReachIndex(row) {
      const code = String(row.eventCode || row.event_code || '').toUpperCase()
      const name = String(row.eventName || row.event_name || '')
      if (code === 'KS_XH' || /消耗确认|科室消耗|计费/.test(name)) return 6
      if (code === 'KS_TXH' || /退消耗|冲销/.test(name)) return 5
      if (code === 'GZ_SHIP_OUT' || /出库至科室|拣货|配送|接收/.test(name)) return 4
      if (code === 'GZ_PREP_IN' || code === 'LV_IN_AUDIT' || /验收入库|赋码|入库/.test(name)) return 2
      if (code === 'GZ_REFUND_TK' || code === 'GZ_REFUND_TH' || code === 'LV_OUT_AUDIT') return 3
      if (code === 'LV_TH_AUDIT' || code === 'LV_TK_AUDIT') return 2
      if (/结算|核销/.test(name)) return 7
      if (/到货验收|验收/.test(name)) return 1
      if (/到货|供应商/.test(name)) return 0
      if (/赋码|UDI/.test(name)) return 2
      if (/跟台|手术/.test(name)) return 5
      return -1
    },
    pickTipRowForNode(reach) {
      const rows = [...(this.flowRows || [])].filter(r => this.eventReachIndex(r) === reach)
      if (!rows.length) {
        // 级联完成的节点：取刚好达到或超过该节点的最早流水
        const cascade = [...(this.flowRows || [])]
          .filter(r => this.eventReachIndex(r) >= reach)
          .sort((a, b) => {
            const ta = new Date(a.eventTime || a.event_time || 0).getTime()
            const tb = new Date(b.eventTime || b.event_time || 0).getTime()
            return ta - tb
          })
        return cascade[0] || null
      }
      rows.sort((a, b) => {
        const ta = new Date(a.eventTime || a.event_time || 0).getTime()
        const tb = new Date(b.eventTime || b.event_time || 0).getTime()
        return tb - ta
      })
      return rows[0]
    },
    /** 悬停气泡字段：对齐效果图「标题 + 键值行」 */
    tipFieldLabels(def) {
      const key = def && def.key
      if (key === 'followUse') {
        return { place: '手术间', bill: '手术单号', person: '跟台人员', time: '操作时间' }
      }
      if (key === 'orReceive') {
        return { place: '手术间', bill: '单据号', person: '接收人', time: '操作时间' }
      }
      if (key === 'consumeConfirm' || key === 'settleWriteoff') {
        return { place: '科室/仓库', bill: '单据号', person: '操作人', time: '操作时间' }
      }
      if (key === 'pickShip') {
        return { place: '仓库', bill: '单据号', person: '配送人', time: '操作时间' }
      }
      return { place: '位置', bill: '单据号', person: '操作人', time: '操作时间' }
    },
    buildTipFields(row, def) {
      const labels = this.tipFieldLabels(def)
      const place = row ? this.formatHolder(row) : ''
      const bill = row ? (row.billNo || row.bill_no || '') : ''
      const person = row ? (row.operatorName || row.operator_name || '') : ''
      const time = row ? this.formatEventTime(row) : ''
      return [
        { label: labels.place, value: (place && place !== '—') ? place : '—' },
        { label: labels.bill, value: bill || '—' },
        { label: labels.person, value: person || '—' },
        { label: labels.time, value: (time && time !== '—') ? time : '—' }
      ]
    },
    onTraceDirectionChange() {
      // 方向切换后 popover 自行关闭，无需额外状态
    },
    formatEventTime(row) {
      const t = row.eventTime != null ? row.eventTime : (row.event_time != null ? row.event_time : row.createTime)
      if (!t) return '—'
      return this.parseTime(t, '{y}-{m}-{d} {h}:{i}:{s}')
    },
    /** 履历图时间节点：效果图口径 HH:mm */
    formatNodeClock(row) {
      const t = row.eventTime != null ? row.eventTime : (row.event_time != null ? row.event_time : row.createTime)
      if (!t) return '—'
      return this.parseTime(t, '{h}:{i}')
    },
    formatSpecModel(row) {
      const s = (row.materialSpeci || row.material_speci || '').toString()
      const m = (row.materialModel || row.material_model || '').toString()
      if (s && m) return s + ' / ' + m
      return s || m || '—'
    },
    formatBatchExpiry(row) {
      const batch = (row.batchNumber || row.batch_number || '').toString()
      const end = row.endTime || row.end_time
      const endText = end ? this.parseTime(end, '{y}-{m}-{d}') : ''
      if (batch && endText) return batch + ' / ' + endText
      return batch || endText || '—'
    },
    formatHolder(row) {
      const dept = (row.departmentName || row.department_name || '').toString()
      const wh = (row.warehouseName || row.warehouse_name || '').toString()
      if (dept) return dept
      if (wh) return wh
      return '—'
    },
    billTagText(row) {
      const code = String(row.eventCode || row.event_code || '').toUpperCase()
      const domain = String(row.billDomain || row.bill_domain || '').toUpperCase()
      if (code === 'GZ_PREP_IN' || domain === 'GZ_ORDER') return '赋码/入库'
      if (code === 'GZ_SHIP_OUT' || domain === 'GZ_SHIPMENT') return '出库单'
      if (code === 'KS_XH' || domain === 'GZ_TRACEABILITY') return '使用记录'
      if (code === 'KS_TXH') return '退消耗'
      if (code === 'GZ_REFUND_TK') return '退库单'
      if (code === 'GZ_REFUND_TH') return '退货单'
      if (/结算|核销/.test(String(row.eventName || ''))) return '结算核销'
      return row.eventName || '流转'
    },
    billTagType(row) {
      const code = String(row.eventCode || row.event_code || '').toUpperCase()
      if (code === 'KS_XH') return 'success'
      if (code === 'GZ_SHIP_OUT') return 'warning'
      if (code === 'GZ_PREP_IN') return ''
      if (code === 'KS_TXH' || code.indexOf('REFUND') >= 0) return 'danger'
      return 'info'
    },
    billingText(row) {
      const code = String(row.eventCode || row.event_code || '').toUpperCase()
      const status = String(row.masterStatus || row.master_status || '').toUpperCase()
      if (code === 'KS_XH' || status === 'CONSUMED') return '已计费'
      return '未计费'
    },
    billingTagType(row) {
      return this.billingText(row) === '已计费' ? 'success' : 'info'
    },
    loadFlowSeries() {
      const q = this.queryParams
      const hasKey = (q.barcodeValue && String(q.barcodeValue).trim())
        || (q.materialCode && String(q.materialCode).trim())
        || (q.billNo && String(q.billNo).trim())
        || (q.hcBarcodeMasterId && String(q.hcBarcodeMasterId).trim())
      if (!hasKey) {
        this.flowRows = []
        this.$nextTick(() => this.updateTableHeight())
        return Promise.resolve()
      }
      this.flowLoading = true
      return listHcBarcodeCirculation({
        ...this.queryParams,
        pageNum: 1,
        pageSize: 500
      }).then((res) => {
        this.flowRows = res.rows || []
        this.flowLoading = false
        this.$nextTick(() => this.updateTableHeight())
      }).catch(() => {
        this.flowRows = []
        this.flowLoading = false
        this.$nextTick(() => this.updateTableHeight())
      })
    },
    getList() {
      this.loading = true
      listHcBarcodeCirculation({ ...this.queryParams }).then(res => {
        this.dataList = res.rows || []
        this.total = res.total || 0
        this.loading = false
        this.loadFlowSeries()
        this.$nextTick(() => this.updateTableHeight())
      }).catch(() => {
        this.dataList = []
        this.total = 0
        this.loading = false
        this.flowRows = []
        this.$nextTick(() => this.updateTableHeight())
      })
    },
    handleQuery() {
      this.queryParams.pageNum = 1
      this.getList()
    },
    resetQuery() {
      this.resetForm('queryForm')
      this.queryParams = {
        pageNum: 1,
        pageSize: 9,
        hcBarcodeMasterId: undefined,
        barcodeValue: undefined,
        materialCode: undefined,
        billNo: undefined
      }
      this.traceDirection = 'forward'
      this.handleQuery()
    },
    handleExport() {
      this.download(
        'hc/barcode/public/circulation/export',
        { ...this.queryParams },
        `高值条码追溯_${new Date().getTime()}.xlsx`
      )
    }
  }
}
</script>

<style scoped>
/* 与到货验收一致：顶/底/左右均为 8px，页面定高保证底边留白可见 */
.hc-barcode-trace.hc-barcode-trace-page {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 84px);
  max-height: calc(100vh - 84px);
  min-height: calc(100vh - 84px);
  padding: 8px !important;
  box-sizing: border-box;
  overflow: hidden;
  position: relative;
}
.hc-barcode-trace >>> .form-fields-container.list-query-panel,
.list-query-panel {
  flex-shrink: 0;
  margin-bottom: 8px;
  padding: 8px 14px !important;
  min-height: 0;
}
.trace-query-form {
  margin-bottom: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}
.trace-query-form >>> .el-form-item {
  margin-bottom: 0;
  margin-right: 12px;
  vertical-align: middle;
}
.trace-query-actions {
  margin-left: 0;
  margin-right: 0 !important;
}
.trace-flow-card {
  flex-shrink: 0;
  margin-bottom: 8px;
  position: relative;
  z-index: 2;
  overflow: visible;
}
.trace-flow-card >>> .el-card__body {
  overflow: visible;
}
.trace-detail-card {
  flex: 1 1 auto;
  min-height: 0;
  margin-bottom: 0;
  position: relative;
  z-index: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
/* 明细框内上下左右留白一致（均为 8px） */
.trace-detail-card >>> .el-card__body {
  flex: 1;
  min-height: 0;
  padding: 8px !important;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}
.trace-detail-card >>> .trace-detail-table {
  width: 100%;
  margin: 0 !important;
  flex: 1;
}
.trace-detail-card >>> .trace-detail-table::before {
  display: none !important;
}
/* 明细行高与库存查询「库存明细查询」一致：表头/数据行均为 42px */
.trace-detail-card >>> .trace-detail-table .el-table__header-wrapper th,
.trace-detail-card >>> .trace-detail-table .el-table__header-wrapper th.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
}
.trace-detail-card >>> .trace-detail-table .el-table__header-wrapper th .cell {
  height: 42px !important;
  line-height: 20px !important;
  display: inline-flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.trace-detail-card >>> .trace-detail-table .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
}
.trace-detail-card >>> .trace-detail-table .el-table__body td.el-table__cell > .cell {
  height: 42px !important;
  line-height: 20px !important;
  display: flex !important;
  align-items: center !important;
  box-sizing: border-box !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
}
.trace-detail-card >>> .trace-detail-table .el-table__body-wrapper {
  overflow-x: auto !important;
  overflow-y: hidden !important;
}
.trace-flow-card >>> .el-card__body {
  padding: 12px 14px 10px !important;
}
.trace-flow-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  flex-wrap: wrap;
  gap: 8px;
}
.trace-flow-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.trace-flow-tools {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}
.trace-legend {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #909399;
  font-size: 12px;
}
.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
}
.legend-dot--current {
  background: #2f6bff;
  box-shadow: 0 0 0 3px rgba(47, 107, 255, 0.22);
}
.legend-check {
  color: #22c55e;
  font-size: 14px;
}
.trace-flow-body {
  min-height: 168px;
  padding: 8px 6px 6px;
  background: #f7f9fc;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.trace-flow-track {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0;
  overflow-x: auto;
  overflow-y: visible;
  padding: 24px 16px 10px;
  width: 100%;
  box-sizing: border-box;
}
.trace-node {
  position: relative;
  flex: 1 1 0;
  min-width: 118px;
  text-align: center;
  padding: 6px 8px 8px;
  border-radius: 10px;
  box-sizing: border-box;
}
.trace-node-ref {
  display: block;
  width: 100%;
  text-align: center;
  cursor: pointer;
}
.trace-node.is-current {
  background: rgba(47, 107, 255, 0.08);
}
.trace-node-connector {
  position: absolute;
  top: 26px;
  left: calc(50% + 24px);
  right: calc(-50% + 24px);
  height: 3px;
  background: #c9d7f5;
  z-index: 0;
}
.trace-node.is-done .trace-node-connector,
.trace-node.is-current .trace-node-connector,
.trace-node.is-settled .trace-node-connector {
  background: #2f6bff;
}
.trace-node-arrow {
  position: absolute;
  right: -1px;
  top: 50%;
  width: 0;
  height: 0;
  border-top: 5px solid transparent;
  border-bottom: 5px solid transparent;
  border-left: 7px solid #2f6bff;
  transform: translateY(-50%);
}
.trace-flow-track.is-reverse .trace-node-arrow {
  right: auto;
  left: -1px;
  border-left: none;
  border-right: 7px solid #2f6bff;
}
.trace-node-mark {
  position: relative;
  z-index: 1;
  width: 44px;
  height: 44px;
  margin: 0 auto 8px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border: 2px solid #c0c4cc;
  color: #909399;
  box-sizing: border-box;
  font-size: 20px;
  cursor: pointer;
}
.trace-node-icon {
  font-size: 22px;
  line-height: 1;
}
.trace-node.is-done .trace-node-mark {
  border-color: #2f6bff;
  color: #fff;
  background: #2f6bff;
}
.trace-node.is-current .trace-node-mark {
  border-color: #2f6bff;
  color: #fff;
  background: #2f6bff;
  box-shadow: 0 0 0 4px rgba(47, 107, 255, 0.18);
}
.trace-node.is-settled .trace-node-mark {
  border-color: #22c55e;
  color: #fff;
  background: #22c55e;
}
.trace-node-label {
  font-size: 13px;
  font-weight: 700;
  color: #303133;
  line-height: 1.25;
  margin-bottom: 1px;
}
.trace-node.is-current .trace-node-label {
  color: #2f6bff;
}
.trace-node.is-pending .trace-node-label {
  color: #606266;
  font-weight: 600;
}
.trace-node-place {
  font-size: 12px;
  color: #909399;
  line-height: 1.2;
  margin-bottom: 4px;
  min-height: 14px;
}
.trace-node-time {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  line-height: 1.2;
  margin-bottom: 1px;
  font-variant-numeric: tabular-nums;
}
.trace-node.is-pending .trace-node-time {
  color: #c0c4cc;
}
.trace-node-sub {
  font-size: 12px;
  color: #909399;
  line-height: 1.2;
  min-height: 14px;
}
</style>

<style>
/* 非 scoped：与到货验收一致，强制顶/底/左右 8px，避免被全局 .app-container 覆盖 */
.app-container.hc-barcode-trace-page {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - 84px);
  height: calc(100vh - 84px);
  max-height: calc(100vh - 84px);
  overflow: hidden;
  box-sizing: border-box;
  padding-top: 8px !important;
  padding-bottom: 8px !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
}
.app-container.hc-barcode-trace-page .list-query-panel {
  flex: 0 0 auto;
}
.app-container.hc-barcode-trace-page .trace-flow-card {
  flex: 0 0 auto;
}
.app-container.hc-barcode-trace-page .trace-detail-card {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.app-container.hc-barcode-trace-page .trace-detail-card > .el-card__body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

/* 挂到 body，避免被履历卡片 overflow 裁切 */
.hc-trace-node-tip-popper {
  min-width: 180px;
  max-width: 280px;
  padding: 10px 12px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.12);
  font-size: 12px;
  color: #606266;
  line-height: 1.55;
  z-index: 5000 !important;
}
.hc-trace-node-tip-popper .tip-title {
  font-size: 13px;
  font-weight: 700;
  color: #303133;
  margin-bottom: 6px;
}
.hc-trace-node-tip-popper .tip-line {
  display: flex;
  gap: 4px;
  white-space: nowrap;
}
.hc-trace-node-tip-popper .tip-line + .tip-line {
  margin-top: 3px;
}
.hc-trace-node-tip-popper .tip-k {
  color: #606266;
  flex-shrink: 0;
}
.hc-trace-node-tip-popper .tip-v {
  color: #303133;
}
</style>
