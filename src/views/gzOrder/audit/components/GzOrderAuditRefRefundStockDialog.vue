<template>
    <el-dialog title="引用备货退库单" :visible.sync="refRsOpen" width="900px" append-to-body @close="onRefRefundStockDialogClose">
      <p style="margin:0 0 8px;color:#909399;font-size:13px">
        仅已审核退库单。出库仓库已锁定为表头仓库；<span v-if="form.departmentId">表头科室已锁定过滤</span><span v-else>未选科室时不按科室过滤，确定后需确认出库科室</span>。
      </p>
      <el-tabs v-model="refRsTabStatus" @tab-click="loadRefRefundStockList">
        <el-tab-pane label="未引用" name="0" />
        <el-tab-pane label="部分引用" name="1" />
        <el-tab-pane label="全部引用" name="2" />
        <el-tab-pane label="全部单据" name="all" />
      </el-tabs>
      <el-table :data="refRsList" v-loading="refRsLoading" highlight-current-row
                @current-change="onRefRefundStockRowChange"
                max-height="360" border size="small">
        <el-table-column type="index" width="50" label="#" align="center"/>
        <el-table-column prop="goodsNo" label="退库单号" min-width="140" show-overflow-tooltip/>
        <el-table-column label="仓库" min-width="120" show-overflow-tooltip>
          <template slot-scope="scope">{{ (scope.row.warehouse && scope.row.warehouse.name) || '--' }}</template>
        </el-table-column>
        <el-table-column label="科室" min-width="120" show-overflow-tooltip>
          <template slot-scope="scope">{{ (scope.row.department && scope.row.department.name) || '--' }}</template>
        </el-table-column>
        <el-table-column label="出库引用" width="90" align="center">
          <template slot-scope="scope">
            <span v-if="scope.row.shipRefStatus === 2">全部引用</span>
            <span v-else-if="scope.row.shipRefStatus === 1">部分引用</span>
            <span v-else>未引用</span>
          </template>
        </el-table-column>
        <el-table-column label="审核时间" width="160" align="center">
          <template slot-scope="scope">{{ formatDisplayDateTime(scope.row.auditDate, scope.row.createTime) }}</template>
        </el-table-column>
      </el-table>
      <span slot="footer" class="dialog-footer">
        <el-button class="spd-btn spd-btn--secondary" @click="refRsOpen = false">取 消</el-button>
        <el-button type="primary" class="spd-btn spd-btn--primary" :disabled="refRsTabStatus === '2'" :title="refRsTabStatus === '2' ? '当前页签仅供查阅，不能带入' : ''" @click="confirmRefRefundStock">确 定</el-button>
      </span>
    </el-dialog>
</template>

<script>
import { createHostProxyMixin } from '@/mixins/hostProxyMixin'

export default {
  name: 'GzOrderAuditRefRefundStockDialog',
  mixins: [createHostProxyMixin(vm => vm.$options && vm.$options.name === 'Audit' && vm.refRsOpen !== undefined)],
  inheritAttrs: false
}
</script>
