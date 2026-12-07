<template>
  <div class="app-container list-page hc-barcode-trace">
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
        <div class="trace-flow-track">
          <div
            v-for="(node, idx) in displayNodes"
            :key="node.key"
            class="trace-node"
            :class="[
              'is-' + node.status,
              { 'is-last': idx === displayNodes.length - 1 }
            ]"
            @mouseenter="activeHoverKey = node.key"
            @mouseleave="activeHoverKey = ''"
          >
            <div class="trace-node-connector" v-if="idx < displayNodes.length - 1" />
            <div class="trace-node-mark">
              <i v-if="node.status === 'done'" class="el-icon-success" />
              <span v-else class="trace-node-bullet" />
            </div>
            <div class="trace-node-label">{{ node.label }}</div>
            <div class="trace-node-place">{{ node.place || '—' }}</div>

            <div
              v-if="activeHoverKey === node.key && node.tip"
              class="trace-node-tip"
            >
              <div v-for="(line, li) in node.tipLines" :key="li" class="tip-line">{{ line }}</div>
            </div>
          </div>
        </div>
        <div class="trace-flow-summary">{{ flowSummaryText }}</div>
      </div>
    </el-card>

    <el-card shadow="never" class="trace-detail-card">
      <div class="trace-detail-title">高值耗材追溯明细</div>
      <el-table v-loading="loading" :data="dataList" border stripe size="small" :max-height="tableMaxHeight">
        <el-table-column label="标签码" prop="barcodeValue" min-width="150" show-overflow-tooltip fixed="left" />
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

      <pagination
        v-show="total > 0"
        :total="total"
        :page.sync="queryParams.pageNum"
        :limit.sync="queryParams.pageSize"
        @pagination="getList"
      />
    </el-card>
  </div>
</template>

<script>
import { listHcBarcodeCirculation } from '@/api/warehouse/hcBarcodePublic'

/** 固定履历节点（顺序不可少） */
const TRACE_NODE_DEFS = [
  { key: 'supplierArrival', label: '供应商到货', place: '供应商', reach: 0 },
  { key: 'arrivalAccept', label: '到货验收', place: '中心库', reach: 1 },
  { key: 'udiCode', label: 'UDI/赋码', place: '中心库', reach: 2 },
  { key: 'centerIn', label: '中心库入库', place: '中心库', reach: 3 },
  { key: 'pickShip', label: '拣货配送', place: '中心库', reach: 4 },
  { key: 'orReceive', label: '手术间接收', place: '手术间', reach: 5 },
  { key: 'followUse', label: '跟台使用', place: '手术间', reach: 6 },
  { key: 'consumeConfirm', label: '消耗确认', place: '消耗计费', reach: 7 },
  { key: 'settleWriteoff', label: '结算核销', place: '已结算核销', reach: 8 }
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
      tableMaxHeight: 420,
      traceDirection: 'forward',
      activeHoverKey: '',
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        hcBarcodeMasterId: undefined,
        barcodeValue: undefined,
        materialCode: undefined,
        billNo: undefined
      },
      _resizeHandler: null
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
      if (consumed && max < 7) max = 7
      return max
    },
    displayNodes() {
      const reached = this.reachedIndex
      const nodes = TRACE_NODE_DEFS.map((def) => {
        let status = 'pending'
        if (reached < 0) {
          status = 'pending'
        } else if (def.reach < reached) {
          status = 'done'
        } else if (def.reach === reached) {
          status = reached >= TRACE_NODE_DEFS.length - 1 ? 'done' : 'current'
        }
        const tipRow = this.pickTipRowForNode(def.reach)
        const tipLines = tipRow ? this.buildTipLines(tipRow, def) : null
        return {
          ...def,
          status,
          tip: !!tipRow,
          tipLines
        }
      })
      return this.traceDirection === 'reverse' ? nodes.slice().reverse() : nodes
    },
    flowSummaryText() {
      if (this.reachedIndex < 0) {
        return '请输入条码/产品编码查询后展示履历；全链路节点始终展示，完成情况随流水推进。'
      }
      const names = TRACE_NODE_DEFS.map(n => n.label)
      const cur = Math.min(this.reachedIndex, names.length - 1)
      const from = Math.max(0, cur - 2)
      const slice = names.slice(from, cur + 1)
      if (this.reachedIndex >= TRACE_NODE_DEFS.length - 1) {
        return slice.join(' → ') + '，完成高值追溯闭环。'
      }
      return slice.join(' → ') + '，当前停留在「' + names[cur] + '」。'
    }
  },
  created() {
    this.getList()
  },
  mounted() {
    this.$nextTick(() => {
      this.updateTableMaxHeight()
      this._resizeHandler = () => this.updateTableMaxHeight()
      window.addEventListener('resize', this._resizeHandler)
    })
  },
  beforeDestroy() {
    if (this._resizeHandler) {
      window.removeEventListener('resize', this._resizeHandler)
      this._resizeHandler = null
    }
  },
  methods: {
    updateTableMaxHeight() {
      const vh = typeof window !== 'undefined' ? window.innerHeight : 800
      this.tableMaxHeight = Math.max(260, Math.min(520, vh - 460))
    },
    /** 事件码映射到履历节点下标（达到该节点即视为此前节点已完成） */
    eventReachIndex(row) {
      const code = String(row.eventCode || row.event_code || '').toUpperCase()
      const name = String(row.eventName || row.event_name || '')
      if (code === 'KS_XH' || /消耗确认|科室消耗|计费/.test(name)) return 7
      if (code === 'KS_TXH' || /退消耗|冲销/.test(name)) return 6
      if (code === 'GZ_SHIP_OUT' || /出库至科室|拣货|配送|接收/.test(name)) return 5
      if (code === 'GZ_PREP_IN' || code === 'LV_IN_AUDIT' || /验收入库|赋码|入库/.test(name)) return 3
      if (code === 'GZ_REFUND_TK' || code === 'GZ_REFUND_TH' || code === 'LV_OUT_AUDIT') return 4
      if (code === 'LV_TH_AUDIT' || code === 'LV_TK_AUDIT') return 3
      if (/结算|核销/.test(name)) return 8
      if (/到货验收|验收/.test(name)) return 1
      if (/到货|供应商/.test(name)) return 0
      if (/赋码|UDI/.test(name)) return 2
      if (/跟台|手术/.test(name)) return 6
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
    buildTipLines(row, def) {
      const lines = []
      const place = this.formatHolder(row)
      if (place && place !== '—') lines.push((def.place || '位置') + '：' + place)
      const bill = row.billNo || row.bill_no
      if (bill) lines.push('单据：' + bill)
      const op = row.operatorName || row.operator_name
      if (op) lines.push('人员：' + op)
      const t = this.formatEventTime(row)
      if (t && t !== '—') lines.push('时间：' + t)
      const ev = row.eventName || row.event_name
      if (ev) lines.push('事件：' + ev)
      return lines.length ? lines : ['暂无节点明细']
    },
    onTraceDirectionChange() {
      this.activeHoverKey = ''
    },
    formatEventTime(row) {
      const t = row.eventTime != null ? row.eventTime : (row.event_time != null ? row.event_time : row.createTime)
      if (!t) return '—'
      return this.parseTime(t, '{y}-{m}-{d} {h}:{i}:{s}')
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
      }).catch(() => {
        this.flowRows = []
        this.flowLoading = false
      })
    },
    getList() {
      this.loading = true
      listHcBarcodeCirculation({ ...this.queryParams }).then(res => {
        this.dataList = res.rows || []
        this.total = res.total || 0
        this.loading = false
        this.loadFlowSeries()
      }).catch(() => {
        this.dataList = []
        this.total = 0
        this.loading = false
        this.flowRows = []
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
        pageSize: 10,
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
.hc-barcode-trace {
  padding-bottom: 12px;
}
.trace-query-form {
  margin-bottom: 0;
}
.trace-query-actions {
  margin-left: 4px;
}
.list-query-panel {
  margin-bottom: 10px;
}
.trace-flow-card,
.trace-detail-card {
  margin-bottom: 12px;
}
.trace-flow-card >>> .el-card__body,
.trace-detail-card >>> .el-card__body {
  padding: 14px 16px 12px;
}
.trace-flow-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
  flex-wrap: wrap;
  gap: 10px;
}
.trace-flow-title,
.trace-detail-title {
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
  background: #409eff;
  box-shadow: 0 0 0 3px rgba(64, 158, 255, 0.25);
}
.legend-check {
  color: #67c23a;
  font-size: 14px;
}
.trace-flow-body {
  min-height: 140px;
  padding: 8px 4px 4px;
  background: linear-gradient(180deg, #f7fbff 0%, #ffffff 100%);
  border-radius: 6px;
}
.trace-flow-track {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0;
  overflow-x: auto;
  padding: 12px 8px 28px;
}
.trace-node {
  position: relative;
  flex: 1 1 0;
  min-width: 96px;
  text-align: center;
  padding: 0 4px;
}
.trace-node-connector {
  position: absolute;
  top: 14px;
  left: calc(50% + 14px);
  right: calc(-50% + 14px);
  height: 2px;
  background: #d9e6f5;
  z-index: 0;
}
.trace-node.is-done .trace-node-connector,
.trace-node.is-current .trace-node-connector {
  background: #8ec5ff;
}
.trace-node-mark {
  position: relative;
  z-index: 1;
  width: 28px;
  height: 28px;
  margin: 0 auto 8px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border: 2px solid #c0c4cc;
  color: #c0c4cc;
  font-size: 16px;
}
.trace-node.is-done .trace-node-mark {
  border-color: #67c23a;
  color: #67c23a;
  background: #f0f9eb;
}
.trace-node.is-current .trace-node-mark {
  border-color: #409eff;
  background: #ecf5ff;
  box-shadow: 0 0 0 4px rgba(64, 158, 255, 0.18);
}
.trace-node-bullet {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #c0c4cc;
  display: inline-block;
}
.trace-node.is-current .trace-node-bullet {
  background: #409eff;
}
.trace-node-label {
  font-size: 13px;
  font-weight: 600;
  color: #606266;
  line-height: 1.3;
  margin-bottom: 4px;
}
.trace-node.is-done .trace-node-label,
.trace-node.is-current .trace-node-label {
  color: #303133;
}
.trace-node.is-current .trace-node-label {
  color: #409eff;
}
.trace-node-place {
  font-size: 12px;
  color: #909399;
  line-height: 1.2;
}
.trace-node-tip {
  position: absolute;
  left: 50%;
  bottom: calc(100% + 8px);
  transform: translateX(-50%);
  z-index: 5;
  min-width: 180px;
  max-width: 240px;
  padding: 8px 10px;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  text-align: left;
  font-size: 12px;
  color: #606266;
  line-height: 1.6;
  pointer-events: none;
}
.tip-line + .tip-line {
  margin-top: 2px;
}
.trace-flow-summary {
  margin-top: 4px;
  padding: 0 8px 4px;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}
.trace-detail-title {
  margin-bottom: 12px;
}
</style>
