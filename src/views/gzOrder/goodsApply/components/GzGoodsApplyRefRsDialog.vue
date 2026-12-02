<template>
    <el-dialog title="引用备货退库单" :visible.sync="refRsThOpen" width="900px" append-to-body @close="refSupplierPickOpen = false">
      <p style="margin:0 0 8px;color:#909399;font-size:13px">
        仅已审核退库单，仓库已锁定。
        <span v-if="form.supplerId">供应商已锁定，只带入与表头供应商一致的库存行。</span>
        <span v-else>未选供应商时，确定后先选择供应商再带明细。</span>
      </p>
      <el-table :data="refRsThList" v-loading="refRsThLoading" highlight-current-row
                @current-change="onRefRefundStockThRowChange"
                max-height="360" border size="small">
        <el-table-column type="index" width="50" label="#" align="center"/>
        <el-table-column prop="goodsNo" label="退库单号" min-width="140" show-overflow-tooltip/>
        <el-table-column label="仓库" min-width="120" show-overflow-tooltip>
          <template slot-scope="scope">{{ (scope.row.warehouse && scope.row.warehouse.name) || '--' }}</template>
        </el-table-column>
        <el-table-column label="科室" min-width="120" show-overflow-tooltip>
          <template slot-scope="scope">{{ (scope.row.department && scope.row.department.name) || '--' }}</template>
        </el-table-column>
        <el-table-column label="审核时间" width="160" align="center">
          <template slot-scope="scope">{{ formatDisplayDateTime(scope.row.auditDate, scope.row.createTime) }}</template>
        </el-table-column>
      </el-table>
      <span slot="footer" class="dialog-footer">
        <el-button class="spd-btn spd-btn--secondary" @click="refRsThOpen = false">取 消</el-button>
        <el-button type="primary" class="spd-btn spd-btn--primary" @click="confirmRefRefundStockTh">确 定</el-button>
      </span>
    </el-dialog>
</template>

<script>
import { createHostProxyMixin } from '@/mixins/hostProxyMixin'

export default {
  name: 'GzGoodsApplyRefRsDialog',
  mixins: [createHostProxyMixin(vm => vm.$options && vm.$options.name === 'GoodsApply' && vm.refRsThOpen !== undefined)],
  inheritAttrs: false
}
</script>
